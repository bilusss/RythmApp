import { act, fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import * as Location from 'expo-location';
import React from 'react';
import vm from 'vm';
import HeatMap from '../src/components/HeatMap';
import { buildMapHtml } from '../src/components/map/buildMapHtml';

const place = (latitude, longitude, count, label) => ({ latitude, longitude, count, label });
const home = place(50.0647, 19.945, 4, 'Praca');

// Only the part of the document written by us: the inlined library is not under test.
const ownScript = (html) => html.slice(html.indexOf('id="rytm"'));

describe('buildMapHtml', () => {
  it('uses OpenStreetMap tiles with visible attribution and no CDN code', () => {
    const html = buildMapHtml({ clusters: [home] });
    expect(html).toContain('https://tile.openstreetmap.org/{z}/{x}/{y}.png');
    expect(html).toContain('© OpenStreetMap');
    expect(html).not.toMatch(/<script[^>]+src=/);
    expect(html).not.toMatch(/<link[^>]+href=/);
  });

  it('cannot be broken out of by a category name', () => {
    const evil = '</script><img src=x onerror=alert(1)>';
    const html = buildMapHtml({ clusters: [place(50, 19, 1, evil)] });
    expect(html).not.toContain(evil);
    expect(html).not.toContain('<img src=x');
    expect(ownScript(html)).toContain('\\u003c/script>\\u003cimg');
    expect(ownScript(html)).toContain('textContent');
    expect(ownScript(html).match(/<\/script>/g)).toHaveLength(1);
  });

  it('darkens only the tiles in the dark theme', () => {
    expect(buildMapHtml({ clusters: [home], dark: true })).toMatch(
      /\.leaflet-tile-pane\s*\{\s*filter:/
    );
    expect(buildMapHtml({ clusters: [home] })).not.toMatch(/\.leaflet-tile-pane\s*\{\s*filter:/);
  });

  it('passes places and the user position as data', () => {
    const html = buildMapHtml({ clusters: [home], userPosition: { latitude: 1, longitude: 2 } });
    expect(ownScript(html)).toContain('"userPosition":{"latitude":1,"longitude":2}');
    expect(ownScript(html)).toContain('"label":"Praca"');
  });

  it('produces a script that parses', () => {
    const html = buildMapHtml({ clusters: [home] });
    const script = ownScript(html).slice(ownScript(html).indexOf('>') + 1);
    expect(() => new Function(script.slice(0, script.indexOf('</script>')))).not.toThrow();
  });
});

// Runs our script the way a page does: top-level variables are globals, and some names (like
// `top`) already exist on window as read-only properties.
function runMapScript(html) {
  const heat = [];
  const chain = new Proxy(function () {}, { get: () => () => chain });
  const L = {
    map: () => ({ attributionControl: chain, setView() {}, fitBounds() {}, on() {} }),
    tileLayer: () => chain,
    heatLayer: (points) => {
      heat.push(...points);
      return chain;
    },
    divIcon: () => ({}),
    marker: () => chain,
    circleMarker: () => chain,
  };
  const element = () => ({ style: {}, getBoundingClientRect: () => ({}) });
  const window = { L };
  const context = vm.createContext({ L, window, document: { createElement: element } });
  Object.defineProperty(context, 'top', { value: window, writable: false, enumerable: true });
  const own = ownScript(html);
  vm.runInContext(own.slice(own.indexOf('>') + 1, own.indexOf('</script>')), context);
  return heat;
}

it('weights the heat spots by the number of visits', () => {
  const html = buildMapHtml({ clusters: [home, place(50.06, 19.94, 1, 'Relaks')] });
  expect(JSON.stringify(runMapScript(html))).toBe('[[50.0647,19.945,1],[50.06,19.94,0.5875]]');
});

describe('HeatMap', () => {
  afterEach(() => jest.clearAllMocks());

  it('explains why there is no map', async () => {
    await render(<HeatMap clusters={[]} gpsEnabled={false} />);
    expect(screen.getByTestId('heatmap-empty')).toHaveTextContent(/Włącz lokalizację GPS/);
    expect(screen.queryByTestId('map-view')).toBeNull();
    expect(screen.queryByTestId('map-locate')).toBeNull();
    expect(screen.getByText('często')).toBeTruthy();
  });

  it('shows the map for places', async () => {
    await render(<HeatMap clusters={[home]} gpsEnabled />);
    expect(screen.getByTestId('map-view').props.source.html).toContain('"label":"Praca"');
  });

  it('offers a retry when the tiles cannot be loaded', async () => {
    const user = userEvent.setup();
    await render(<HeatMap clusters={[home]} gpsEnabled />);
    await fireEvent(screen.getByTestId('map-view'), 'message', {
      nativeEvent: { data: JSON.stringify({ type: 'rytm:tiles-error' }) },
    });
    expect(screen.getByTestId('map-error')).toHaveTextContent(/Nie udało się wczytać mapy/);
    await user.press(screen.getByTestId('map-retry'));
    expect(screen.getByTestId('map-view')).toBeTruthy();
  });

  it('ignores unrelated messages', async () => {
    await render(<HeatMap clusters={[home]} gpsEnabled />);
    await fireEvent(screen.getByTestId('map-view'), 'message', { nativeEvent: { data: 'hello' } });
    expect(screen.queryByTestId('map-error')).toBeNull();
  });

  it('centres on the user, even without any places yet', async () => {
    const user = userEvent.setup();
    await render(<HeatMap clusters={[]} gpsEnabled />);
    await user.press(screen.getByTestId('map-locate'));
    expect(screen.getByTestId('map-view').props.source.html).toContain(
      '"userPosition":{"latitude":50.0647,"longitude":19.945}'
    );
  });

  it('says when the position cannot be found', async () => {
    Location.getCurrentPositionAsync.mockRejectedValueOnce(new Error('no fix'));
    await render(<HeatMap clusters={[home]} gpsEnabled />);
    await act(async () => {
      await fireEvent.press(screen.getByTestId('map-locate'));
    });
    expect(await screen.findByText('Nie udało się ustalić lokalizacji.')).toBeTruthy();
  });
});
