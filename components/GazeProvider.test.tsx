import { describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { GazeProvider, useGaze } from './GazeProvider';

function Probe() {
  const g = useGaze();
  return (
    <div>
      <span data-testid="focused">{g.focusedCardId ?? 'none'}</span>
      <span data-testid="source">{g.selectionSource ?? 'none'}</span>
      <span data-testid="permission">{g.permissionState}</span>
      <span data-testid="tracker">{g.trackerState}</span>
      <span data-testid="error">{g.trackerError ?? 'none'}</span>
      <span data-testid="calibrated">{String(g.calibrated)}</span>
      <button onClick={() => g.selectManually('a')}>select-a</button>
      <button onClick={() => g.selectManually(null)}>select-null</button>
      <button onClick={() => g.selectByGaze('b')}>gaze-b</button>
      <button onClick={() => g.resetFocus()}>reset</button>
      <button onClick={() => g.setPermissionState('granted')}>perm-grant</button>
      <button onClick={() => g.setPermissionState('denied')}>perm-deny</button>
      <button onClick={() => g.setTrackerState('running')}>tracker-running</button>
      <button onClick={() => g.setTrackerState('failed')}>tracker-failed</button>
      <button onClick={() => g.setTrackerError('boom')}>set-error</button>
      <button onClick={() => g.setCalibrated(true)}>calibrate</button>
    </div>
  );
}

const renderProvider = () =>
  render(
    <GazeProvider>
      <Probe />
    </GazeProvider>,
  );

const click = (label: string) => {
  act(() => {
    screen.getByText(label).click();
  });
};

describe('GazeProvider', () => {
  it('starts with sensible defaults', () => {
    renderProvider();
    expect(screen.getByTestId('focused')).toHaveTextContent('none');
    expect(screen.getByTestId('source')).toHaveTextContent('none');
    expect(screen.getByTestId('permission')).toHaveTextContent('unknown');
    expect(screen.getByTestId('tracker')).toHaveTextContent('idle');
    expect(screen.getByTestId('error')).toHaveTextContent('none');
    expect(screen.getByTestId('calibrated')).toHaveTextContent('false');
  });

  it('throws when useGaze is used outside the provider', () => {
    const orig = console.error;
    console.error = () => {};
    try {
      expect(() => render(<Probe />)).toThrow(/useGaze must be used inside/);
    } finally {
      console.error = orig;
    }
  });

  it('selectManually marks the source as click', () => {
    renderProvider();
    click('select-a');
    expect(screen.getByTestId('focused')).toHaveTextContent('a');
    expect(screen.getByTestId('source')).toHaveTextContent('click');
  });

  it('selectByGaze marks the source as gaze', () => {
    renderProvider();
    click('gaze-b');
    expect(screen.getByTestId('focused')).toHaveTextContent('b');
    expect(screen.getByTestId('source')).toHaveTextContent('gaze');
  });

  it('selectManually(null) clears focus and source', () => {
    renderProvider();
    click('select-a');
    click('select-null');
    expect(screen.getByTestId('focused')).toHaveTextContent('none');
    expect(screen.getByTestId('source')).toHaveTextContent('none');
  });

  it('gaze and click can override each other; source updates', () => {
    renderProvider();
    click('select-a');
    expect(screen.getByTestId('source')).toHaveTextContent('click');
    click('gaze-b');
    expect(screen.getByTestId('focused')).toHaveTextContent('b');
    expect(screen.getByTestId('source')).toHaveTextContent('gaze');
    click('select-a');
    expect(screen.getByTestId('source')).toHaveTextContent('click');
  });

  it('resetFocus clears focus and source', () => {
    renderProvider();
    click('gaze-b');
    click('reset');
    expect(screen.getByTestId('focused')).toHaveTextContent('none');
    expect(screen.getByTestId('source')).toHaveTextContent('none');
  });

  it('exposes setters for permission, tracker, error, and calibrated', () => {
    renderProvider();
    click('perm-grant');
    expect(screen.getByTestId('permission')).toHaveTextContent('granted');
    click('perm-deny');
    expect(screen.getByTestId('permission')).toHaveTextContent('denied');
    click('tracker-running');
    expect(screen.getByTestId('tracker')).toHaveTextContent('running');
    click('tracker-failed');
    expect(screen.getByTestId('tracker')).toHaveTextContent('failed');
    click('set-error');
    expect(screen.getByTestId('error')).toHaveTextContent('boom');
    click('calibrate');
    expect(screen.getByTestId('calibrated')).toHaveTextContent('true');
  });
});
