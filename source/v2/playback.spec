systems 2

/// Controls for a twelve-frame recording.
package playback;

/// The position always identifies an existing frame.
system GuidePlayback {
    state {
        frame: Int = 0;
        total_frames: Int = 12;
        playing: Bool = false;
    }

    invariant state.total_frames == 12;
    invariant state.frame >= 0 && state.frame < state.total_frames;

    /// Resume at the current position.
    operation play() {
        update { playing: true };
    }

    /// Refuse to skip past the last frame.
    operation stepForward() {
        require state.frame + 1 < state.total_frames else end-of-trace;
        update { frame: state.frame + 1 };
    }

    /// Seek to a zero-based frame number.
    operation seek(target: Int) {
        require input.target >= 0 && input.target < state.total_frames else out-of-range;
        update { frame: input.target };
    }

    /// Stop and rewind.
    operation reset() {
        update { frame: 0, playing: false };
    }
}
