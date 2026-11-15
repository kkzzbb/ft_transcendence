#include "engine/room.hpp"

#include <stdexcept>
#include <utility>

namespace sauna {

using nlohmann::json;

Room::Room(std::unique_ptr<Game> game, Outbox& outbox) : game_(std::move(game)), outbox_(outbox) {
    if (!game_) {
        throw std::invalid_argument("Room needs a game");
    }
}

void Room::handle(const Event& event) {
    switch (event.kind) {
        case Event::Kind::Join:
            game_->onJoin(event.player);
            outbox_.send(event.player, json{{"type", "welcome"}, {"player", event.player}}.dump());
            break;
        case Event::Kind::Leave:
            game_->onLeave(event.player);
            break;
        case Event::Kind::Message:
            handleMessage(event.player, event.text);
            break;
    }
}

void Room::handleMessage(PlayerId player, const std::string& text) {
    if (text.size() > kMaxMessageBytes) {
        sendError(player, "message too large");
        return;
    }
    const json message = json::parse(text, nullptr, /*allow_exceptions=*/false);
    if (!message.is_object() || !message.contains("type") || !message["type"].is_string()) {
        sendError(player, "expected a JSON object with a string \"type\"");
        return;
    }
    if (message["type"] == "input") {
        const auto data = message.value("data", json::object());
        if (!game_->onInput(player, data)) {
            sendError(player, "invalid input");
        }
        return;
    }
    sendError(player, "unknown message type");
}

void Room::sendError(PlayerId player, const std::string& message) {
    outbox_.send(player, json{{"type", "error"}, {"message", message}}.dump());
}

void Room::step(double dt) {
    game_->update(dt);
    ++tick_;
}

void Room::publish() {
    outbox_.broadcast(
        json{{"type", "state"}, {"tick", tick_}, {"state", game_->snapshot()}}.dump());
}

}  // namespace sauna
