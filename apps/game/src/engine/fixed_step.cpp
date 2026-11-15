#include "engine/fixed_step.hpp"

#include <stdexcept>

namespace sauna {

FixedStep::FixedStep(double dt, int maxSteps) : dt_(dt), maxSteps_(maxSteps) {
    if (dt <= 0.0 || maxSteps < 1) {
        throw std::invalid_argument("FixedStep needs dt > 0 and maxSteps >= 1");
    }
}

int FixedStep::advance(double elapsed) {
    if (elapsed > 0.0) {
        accumulator_ += elapsed;
    }
    int steps = 0;
    while (accumulator_ >= dt_ && steps < maxSteps_) {
        accumulator_ -= dt_;
        ++steps;
    }
    if (steps == maxSteps_ && accumulator_ >= dt_) {
        accumulator_ = 0.0;  // too far behind: drop the backlog
    }
    return steps;
}

}  // namespace sauna
