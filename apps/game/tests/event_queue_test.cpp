#include <doctest/doctest.h>

#include <thread>
#include <vector>

#include "engine/event_queue.hpp"

TEST_CASE("EventQueue drains events in push order and empties itself") {
    sauna::EventQueue<int> queue;
    queue.push(1);
    queue.push(2);
    CHECK(queue.drain() == std::vector{1, 2});
    CHECK(queue.drain().empty());
}

TEST_CASE("EventQueue loses nothing when several threads push") {
    sauna::EventQueue<int> queue;
    std::vector<std::thread> threads;
    for (int t = 0; t < 4; ++t) {
        threads.emplace_back([&queue] {
            for (int i = 0; i < 1000; ++i) {
                queue.push(i);
            }
        });
    }
    std::size_t total = 0;
    for (auto& thread : threads) {
        thread.join();
    }
    total += queue.drain().size();
    CHECK(total == 4000);
}
