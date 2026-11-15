#include <doctest/doctest.h>

#include <limits>

#include "games/sandbox.hpp"

using nlohmann::json;
using sauna::Sandbox;

namespace {

json player(const Sandbox& game, std::size_t index) { return game.snapshot()["players"][index]; }

}  // namespace

TEST_CASE("Sandbox spawns players in the centre and removes them when they leave") {
    Sandbox game;
    game.onJoin(1);
    CHECK(player(game, 0) == json{{"id", 1}, {"x", 400.0}, {"y", 300.0}});
    game.onLeave(1);
    CHECK(game.snapshot()["players"].empty());
}

TEST_CASE("Sandbox moves a player in its input direction at a fixed speed") {
    Sandbox game;
    game.onJoin(1);
    REQUIRE(game.onInput(1, {{"x", 1}, {"y", 0}}));
    game.update(0.5);
    CHECK(player(game, 0)["x"].get<double>() == doctest::Approx(500.0));
    CHECK(player(game, 0)["y"].get<double>() == doctest::Approx(300.0));
}

TEST_CASE("Sandbox keeps players inside the arena") {
    Sandbox game;
    game.onJoin(1);
    REQUIRE(game.onInput(1, {{"x", -1}, {"y", 0}}));
    game.update(100.0);
    CHECK(player(game, 0)["x"].get<double>() == doctest::Approx(0.0));
}

TEST_CASE("Sandbox rejects input that is not a valid direction") {
    Sandbox game;
    game.onJoin(1);
    CHECK_FALSE(game.onInput(1, json::array()));
    CHECK_FALSE(game.onInput(1, {{"x", 1}}));
    CHECK_FALSE(game.onInput(1, {{"x", "left"}, {"y", 0}}));
    CHECK_FALSE(game.onInput(1, {{"x", std::numeric_limits<double>::infinity()}, {"y", 0}}));
    CHECK_FALSE(game.onInput(2, {{"x", 0}, {"y", 0}}));  // not in the game
}
