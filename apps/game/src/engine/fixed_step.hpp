#pragma once

namespace sauna {

// Turns real elapsed time into a whole number of fixed-size simulation steps.
//
// Games are simulated with a constant `dt` so they behave the same on every machine and every
// run. Leftover time carries over to the next call. If the server falls far behind (a long pause,
// a debugger), at most `maxSteps` are run and the rest is dropped instead of trying to catch up.
class FixedStep {
public:
    FixedStep(double dt, int maxSteps);

    // Add `elapsed` seconds of real time; returns how many steps of dt() to run now.
    int advance(double elapsed);

    [[nodiscard]] double dt() const { return dt_; }

private:
    double dt_;
    int maxSteps_;
    double accumulator_ = 0.0;
};

}  // namespace sauna
