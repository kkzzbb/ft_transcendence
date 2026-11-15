#pragma once

#include <map>

#include "engine/game.hpp"

namespace sauna {

// A placeholder game until the real one is chosen: every player is a dot that moves in the
// direction it last sent, inside a fixed arena. It exercises the whole pipeline (join, input,
// fixed-step update, snapshot) and nothing more.
//
// Input:    {"x": -1..1, "y": -1..1}   the direction to move in
// Snapshot: {"width": W, "height": H, "players": [{"id": 1, "x": 400, "y": 300}, ...]}
class Sandbox final : public Game {
public:
    static constexpr double kWidth = 800.0;
    static constexpr double kHeight = 600.0;
    static constexpr double kSpeed = 200.0;  // units per second

    void onJoin(PlayerId player) override;
    void onLeave(PlayerId player) override;
    bool onInput(PlayerId player, const nlohmann::json& input) override;
    void update(double dt) override;
    [[nodiscard]] nlohmann::json snapshot() const override;

private:
    struct Dot {
        double x;
        double y;
        double dirX = 0.0;
        double dirY = 0.0;
    };
    std::map<PlayerId, Dot> dots_;
};

}  // namespace sauna
