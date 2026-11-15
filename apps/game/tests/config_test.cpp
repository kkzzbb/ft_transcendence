#include <doctest/doctest.h>

#include <map>
#include <stdexcept>

#include "config.hpp"

namespace {

sauna::EnvLookup fakeEnv(std::map<std::string, std::string> values) {
    return [values = std::move(values)](const std::string& name) -> std::optional<std::string> {
        const auto it = values.find(name);
        return it == values.end() ? std::nullopt : std::optional(it->second);
    };
}

}  // namespace

TEST_CASE("readConfig uses defaults when nothing is set") {
    const auto config = sauna::readConfig(fakeEnv({}));
    CHECK(config.port == 4000);
    CHECK(config.tickRate == 30);
}

TEST_CASE("readConfig reads the port and tick rate") {
    const auto config =
        sauna::readConfig(fakeEnv({{"GAME_PORT", "5000"}, {"GAME_TICK_RATE", "60"}}));
    CHECK(config.port == 5000);
    CHECK(config.tickRate == 60);
}

TEST_CASE("readConfig rejects values that are not valid") {
    CHECK_THROWS_AS(sauna::readConfig(fakeEnv({{"GAME_PORT", "abc"}})), std::invalid_argument);
    CHECK_THROWS_AS(sauna::readConfig(fakeEnv({{"GAME_PORT", "80x"}})), std::invalid_argument);
    CHECK_THROWS_AS(sauna::readConfig(fakeEnv({{"GAME_PORT", "70000"}})), std::invalid_argument);
    CHECK_THROWS_AS(sauna::readConfig(fakeEnv({{"GAME_TICK_RATE", "0"}})), std::invalid_argument);
}
