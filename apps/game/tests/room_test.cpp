#include <doctest/doctest.h>

#include <memory>
#include <string>
#include <utility>
#include <vector>

#include "engine/room.hpp"

using nlohmann::json;

namespace {

struct FakeOutbox final : sauna::Outbox {
    std::vector<std::pair<sauna::PlayerId, json>> sent;
    std::vector<json> broadcasts;
    void send(sauna::PlayerId player, const std::string& text) override {
        sent.emplace_back(player, json::parse(text));
    }
    void broadcast(const std::string& text) override { broadcasts.push_back(json::parse(text)); }
};

// Records what the room calls; accepts input only if it has "ok": true.
struct FakeGame final : sauna::Game {
    std::vector<std::string>* log;
    explicit FakeGame(std::vector<std::string>* l) : log(l) {}
    void onJoin(sauna::PlayerId p) override { log->push_back("join " + std::to_string(p)); }
    void onLeave(sauna::PlayerId p) override { log->push_back("leave " + std::to_string(p)); }
    bool onInput(sauna::PlayerId p, const json& input) override {
        log->push_back("input " + std::to_string(p));
        return input.value("ok", false);
    }
    void update(double) override { log->push_back("update"); }
    json snapshot() const override { return {{"hello", "world"}}; }
};

struct Fixture {
    std::vector<std::string> log;
    FakeOutbox outbox;
    sauna::Room room{std::make_unique<FakeGame>(&log), outbox};
};

}  // namespace

TEST_CASE("Room welcomes a joining player") {
    Fixture f;
    f.room.handle({sauna::Event::Kind::Join, 7, {}});
    CHECK(f.log == std::vector<std::string>{"join 7"});
    REQUIRE(f.outbox.sent.size() == 1);
    CHECK(f.outbox.sent[0].first == 7);
    CHECK(f.outbox.sent[0].second == json{{"type", "welcome"}, {"player", 7}});
}

TEST_CASE("Room passes input to the game and reports rejected input") {
    Fixture f;
    f.room.handle({sauna::Event::Kind::Message, 1, R"({"type":"input","data":{"ok":true}})"});
    CHECK(f.outbox.sent.empty());
    f.room.handle({sauna::Event::Kind::Message, 1, R"({"type":"input","data":{}})"});
    REQUIRE(f.outbox.sent.size() == 1);
    CHECK(f.outbox.sent[0].second["type"] == "error");
    CHECK(f.log == std::vector<std::string>{"input 1", "input 1"});
}

TEST_CASE("Room answers malformed messages with an error and does not call the game") {
    Fixture f;
    for (const char* text : {"not json", "[1,2]", R"({"type":3})", R"({"type":"dance"})"}) {
        f.room.handle({sauna::Event::Kind::Message, 1, text});
    }
    f.room.handle({sauna::Event::Kind::Message, 1, std::string(5000, ' ')});
    CHECK(f.outbox.sent.size() == 5);
    CHECK(f.log.empty());
}

TEST_CASE("Room counts ticks and broadcasts the snapshot") {
    Fixture f;
    f.room.step(0.1);
    f.room.step(0.1);
    f.room.publish();
    CHECK(f.room.tick() == 2);
    REQUIRE(f.outbox.broadcasts.size() == 1);
    CHECK(f.outbox.broadcasts[0] ==
          json{{"type", "state"}, {"tick", 2}, {"state", {{"hello", "world"}}}});
}
