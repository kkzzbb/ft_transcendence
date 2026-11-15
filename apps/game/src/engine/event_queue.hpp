#pragma once

#include <mutex>
#include <utility>
#include <vector>

namespace sauna {

// Hands events from network threads to the game loop thread.
// Network threads push(); the game loop calls drain() once per tick and gets everything at once.
template <typename T>
class EventQueue {
public:
    void push(T event) {
        std::lock_guard lock(mutex_);
        events_.push_back(std::move(event));
    }

    [[nodiscard]] std::vector<T> drain() {
        std::vector<T> out;
        {
            std::lock_guard lock(mutex_);
            out.swap(events_);
        }
        return out;
    }

private:
    std::mutex mutex_;
    std::vector<T> events_;
};

}  // namespace sauna
