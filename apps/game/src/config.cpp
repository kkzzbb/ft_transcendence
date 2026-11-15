#include "config.hpp"

#include <charconv>
#include <stdexcept>

namespace sauna {

namespace {

int readInt(const EnvLookup& getenv, const std::string& name, int fallback, int min, int max) {
    const auto raw = getenv(name);
    if (!raw) {
        return fallback;
    }
    int value = 0;
    const char* end = raw->data() + raw->size();
    const auto [ptr, ec] = std::from_chars(raw->data(), end, value);
    if (ec != std::errc{} || ptr != end || value < min || value > max) {
        throw std::invalid_argument(name + " must be a whole number from " + std::to_string(min) +
                                    " to " + std::to_string(max) + ", got \"" + *raw + "\"");
    }
    return value;
}

}  // namespace

Config readConfig(const EnvLookup& getenv) {
    Config config;
    config.port = readInt(getenv, "GAME_PORT", config.port, 1, 65535);
    config.tickRate = readInt(getenv, "GAME_TICK_RATE", config.tickRate, 1, 240);
    return config;
}

}  // namespace sauna
