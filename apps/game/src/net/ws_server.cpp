#include "net/ws_server.hpp"

#include <stdexcept>

namespace sauna {

WsServer::WsServer(int port, EventQueue<Event>& events)
    : server_(port, "0.0.0.0"), events_(events) {
    server_.disablePerMessageDeflate();
    server_.setOnClientMessageCallback(
        [this](const std::shared_ptr<ix::ConnectionState>& state, ix::WebSocket& socket,
               const ix::WebSocketMessagePtr& message) { onMessage(state, socket, message); });
}

WsServer::~WsServer() { stop(); }

void WsServer::start() {
    const auto [ok, error] = server_.listen();
    if (!ok) {
        throw std::runtime_error("cannot listen: " + error);
    }
    server_.start();
}

void WsServer::stop() { server_.stop(); }

void WsServer::onMessage(const std::shared_ptr<ix::ConnectionState>& state, ix::WebSocket& socket,
                         const ix::WebSocketMessagePtr& message) {
    const std::string& connection = state->getId();
    switch (message->type) {
        case ix::WebSocketMessageType::Open: {
            const PlayerId player = nextPlayer_++;
            {
                std::lock_guard lock(mutex_);
                players_[connection] = player;
                sockets_[player] = &socket;
            }
            events_.push({Event::Kind::Join, player, {}});
            break;
        }
        case ix::WebSocketMessageType::Close: {
            PlayerId player = 0;
            {
                std::lock_guard lock(mutex_);
                const auto it = players_.find(connection);
                if (it == players_.end()) {
                    return;
                }
                player = it->second;
                players_.erase(it);
                sockets_.erase(player);
            }
            events_.push({Event::Kind::Leave, player, {}});
            break;
        }
        case ix::WebSocketMessageType::Message: {
            if (message->binary) {
                return;
            }
            PlayerId player = 0;
            {
                std::lock_guard lock(mutex_);
                const auto it = players_.find(connection);
                if (it == players_.end()) {
                    return;
                }
                player = it->second;
            }
            events_.push({Event::Kind::Message, player, message->str});
            break;
        }
        default:
            break;
    }
}

void WsServer::send(PlayerId player, const std::string& text) {
    std::lock_guard lock(mutex_);
    const auto it = sockets_.find(player);
    if (it != sockets_.end()) {
        it->second->sendText(text);
    }
}

void WsServer::broadcast(const std::string& text) {
    std::lock_guard lock(mutex_);
    for (const auto& [player, socket] : sockets_) {
        socket->sendText(text);
    }
}

}  // namespace sauna
