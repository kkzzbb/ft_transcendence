#pragma once

#include <functional>
#include <optional>
#include <string>

namespace sauna {

struct Config {
    int port = 4000;
    int tickRate = 30;  // simulation steps per second
};

// Reads GAME_PORT and GAME_TICK_RATE through `getenv`, so tests can pass a fake environment.
// Throws std::invalid_argument for a value that is set but not valid.
using EnvLookup = std::function<std::optional<std::string>(const std::string& name)>;
Config readConfig(const EnvLookup& getenv);

}  // namespace sauna
