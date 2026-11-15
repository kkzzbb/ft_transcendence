#include <doctest/doctest.h>

#include <stdexcept>

#include "engine/fixed_step.hpp"

TEST_CASE("FixedStep runs one step per dt of elapsed time") {
    sauna::FixedStep stepper(0.1, 5);
    CHECK(stepper.advance(0.25) == 2);
    CHECK(stepper.advance(0.06) == 1);  // 0.05 left over + 0.06
    CHECK(stepper.advance(0.0) == 0);
}

TEST_CASE("FixedStep caps the steps and drops the backlog when far behind") {
    sauna::FixedStep stepper(0.1, 3);
    CHECK(stepper.advance(10.0) == 3);
    CHECK(stepper.advance(0.0) == 0);
}

TEST_CASE("FixedStep ignores negative time") { CHECK(sauna::FixedStep(0.1, 3).advance(-1.0) == 0); }

TEST_CASE("FixedStep rejects a bad configuration") {
    CHECK_THROWS_AS(sauna::FixedStep(0.0, 3), std::invalid_argument);
    CHECK_THROWS_AS(sauna::FixedStep(0.1, 0), std::invalid_argument);
}
