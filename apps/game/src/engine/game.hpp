#pragma once

#include <cstdint>
#include <nlohmann/json.hpp>

namespace sauna {

using PlayerId = std::uint32_t;

// The rules of one game. The engine owns the clock and the network; a Game only reacts to
// players joining, leaving and sending input, and advances its state by a fixed time step.
//
// All methods are called from the game loop thread only, so a Game needs no locking.
class Game {
public:
    virtual ~Game() = default;

    virtual void onJoin(PlayerId player) = 0;
    virtual void onLeave(PlayerId player) = 0;

    // `input` is the client's `data` field, already parsed but not validated: check every field.
    // Return false to reject it; the client gets an error message.
    virtual bool onInput(PlayerId player, const nlohmann::json& input) = 0;

    // Advance the simulation by `dt` seconds. Always called with the same `dt`.
    virtual void update(double dt) = 0;

    // The state every client needs to draw the current frame.
    [[nodiscard]] virtual nlohmann::json snapshot() const = 0;
};

}  // namespace sauna
