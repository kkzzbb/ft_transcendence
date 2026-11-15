#include "games/sandbox.hpp"

#include <algorithm>
#include <cmath>

namespace sauna {

using nlohmann::json;

void Sandbox::onJoin(PlayerId player) { dots_.try_emplace(player, Dot{kWidth / 2, kHeight / 2}); }

void Sandbox::onLeave(PlayerId player) { dots_.erase(player); }

bool Sandbox::onInput(PlayerId player, const json& input) {
    const auto dot = dots_.find(player);
    if (dot == dots_.end() || !input.is_object()) {
        return false;
    }
    const auto x = input.find("x");
    const auto y = input.find("y");
    if (x == input.end() || y == input.end() || !x->is_number() || !y->is_number()) {
        return false;
    }
    double dx = x->get<double>();
    double dy = y->get<double>();
    if (!std::isfinite(dx) || !std::isfinite(dy)) {
        return false;
    }
    // Normalise so moving diagonally is not faster than moving straight.
    const double length = std::hypot(dx, dy);
    if (length > 1.0) {
        dx /= length;
        dy /= length;
    }
    dot->second.dirX = dx;
    dot->second.dirY = dy;
    return true;
}

void Sandbox::update(double dt) {
    for (auto& [id, dot] : dots_) {
        dot.x = std::clamp(dot.x + dot.dirX * kSpeed * dt, 0.0, kWidth);
        dot.y = std::clamp(dot.y + dot.dirY * kSpeed * dt, 0.0, kHeight);
    }
}

json Sandbox::snapshot() const {
    json players = json::array();
    for (const auto& [id, dot] : dots_) {
        players.push_back({{"id", id}, {"x", dot.x}, {"y", dot.y}});
    }
    return {{"width", kWidth}, {"height", kHeight}, {"players", std::move(players)}};
}

}  // namespace sauna
