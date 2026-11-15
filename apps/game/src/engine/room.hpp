#pragma once

#include <cstdint>
#include <memory>
#include <string>

#include "engine/game.hpp"

namespace sauna {

// Something that happened on the network, queued for the game loop.
struct Event {
    enum class Kind : std::uint8_t { Join, Leave, Message };
    Kind kind;
    PlayerId player;
    std::string text;  // the raw message, only for Kind::Message
};

// Where the room sends its messages. The WebSocket server implements it; tests use a fake.
class Outbox {
public:
    virtual ~Outbox() = default;
    virtual void send(PlayerId player, const std::string& text) = 0;
    virtual void broadcast(const std::string& text) = 0;
};

// Runs one Game for a group of players and speaks the wire protocol (JSON text messages):
//
//   client -> server  {"type":"input","data":{...}}
//   server -> client  {"type":"welcome","player":<id>}
//                     {"type":"state","tick":<n>,"state":{...}}
//                     {"type":"error","message":"..."}
//
// Keep packages/game-protocol in sync with this.
class Room {
public:
    static constexpr std::size_t kMaxMessageBytes = 4096;

    Room(std::unique_ptr<Game> game, Outbox& outbox);

    void handle(const Event& event);
    void step(double dt);
    void publish();

    [[nodiscard]] std::uint64_t tick() const { return tick_; }

private:
    void handleMessage(PlayerId player, const std::string& text);
    void sendError(PlayerId player, const std::string& message);

    std::unique_ptr<Game> game_;
    Outbox& outbox_;
    std::uint64_t tick_ = 0;
};

}  // namespace sauna
