#include <atomic>
#include <chrono>
#include <csignal>
#include <cstdlib>
#include <exception>
#include <iostream>
#include <memory>
#include <thread>

#include <ixwebsocket/IXNetSystem.h>

#include "config.hpp"
#include "engine/event_queue.hpp"
#include "engine/fixed_step.hpp"
#include "engine/room.hpp"
#include "games/sandbox.hpp"
#include "net/ws_server.hpp"

namespace {

std::atomic<bool> running{true};
static_assert(std::atomic<bool>::is_always_lock_free);

// Docker stops containers with SIGTERM; finish the current tick and exit cleanly.
extern "C" void onSignal(int /*signal*/) { running = false; }

}  // namespace

int main() {
    try {
        const sauna::Config config = sauna::readConfig([](const std::string& name) {
            const char* value = std::getenv(name.c_str());
            return value ? std::optional<std::string>(value) : std::nullopt;
        });

        std::signal(SIGTERM, onSignal);
        std::signal(SIGINT, onSignal);
        ix::initNetSystem();

        sauna::EventQueue<sauna::Event> events;
        sauna::WsServer server(config.port, events);
        sauna::Room room(std::make_unique<sauna::Sandbox>(), server);
        sauna::FixedStep stepper(1.0 / config.tickRate, 5);

        server.start();
        std::cout << "game server listening on :" << config.port << " at " << config.tickRate
                  << " ticks/s" << std::endl;

        using Clock = std::chrono::steady_clock;
        const auto tickLength = std::chrono::duration_cast<Clock::duration>(
            std::chrono::duration<double>(stepper.dt()));
        auto last = Clock::now();
        auto nextTick = last + tickLength;

        while (running) {
            for (const auto& event : events.drain()) {
                room.handle(event);
            }
            const auto now = Clock::now();
            const int steps = stepper.advance(std::chrono::duration<double>(now - last).count());
            last = now;
            for (int i = 0; i < steps; ++i) {
                room.step(stepper.dt());
            }
            if (steps > 0) {
                room.publish();
            }
            std::this_thread::sleep_until(nextTick);
            nextTick += tickLength;
            if (nextTick < Clock::now()) {
                nextTick = Clock::now() + tickLength;  // fell behind; don't spin to catch up
            }
        }

        std::cout << "game server stopping" << std::endl;
        server.stop();
        ix::uninitNetSystem();
        return EXIT_SUCCESS;
    } catch (const std::exception& error) {
        std::cerr << "game server: " << error.what() << std::endl;
        return EXIT_FAILURE;
    }
}
