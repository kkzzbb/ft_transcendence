#pragma once

#include <atomic>
#include <map>
#include <mutex>
#include <string>

#include <ixwebsocket/IXWebSocketServer.h>

#include "engine/event_queue.hpp"
#include "engine/room.hpp"

namespace sauna {

// Accepts WebSocket connections and turns them into Events for the game loop.
// IXWebSocket runs one thread per connection; those threads only push to the queue and never
// touch the game. Sending is safe from the game loop thread.
class WsServer final : public Outbox {
public:
    WsServer(int port, EventQueue<Event>& events);
    ~WsServer() override;

    WsServer(const WsServer&) = delete;
    WsServer& operator=(const WsServer&) = delete;

    // Starts listening; throws std::runtime_error if the port cannot be bound.
    void start();
    void stop();

    void send(PlayerId player, const std::string& text) override;
    void broadcast(const std::string& text) override;

private:
    void onMessage(const std::shared_ptr<ix::ConnectionState>& state, ix::WebSocket& socket,
                   const ix::WebSocketMessagePtr& message);

    ix::WebSocketServer server_;
    EventQueue<Event>& events_;
    std::atomic<PlayerId> nextPlayer_{1};

    std::mutex mutex_;                            // guards the two maps below
    std::map<std::string, PlayerId> players_;     // connection id -> player
    std::map<PlayerId, ix::WebSocket*> sockets_;  // player -> open socket
};

}  // namespace sauna
