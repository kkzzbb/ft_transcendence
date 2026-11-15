cmake_minimum_required(VERSION 3.20)
project(sauna_game LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

option(SAUNA_BUILD_TESTS "Build the unit tests" ON)
option(SAUNA_SANITIZE "Build with AddressSanitizer and UndefinedBehaviorSanitizer" OFF)

# ---------------------------------------------------------------------------
# Third-party libraries, downloaded at configure time and pinned to a release.
# ---------------------------------------------------------------------------
include(FetchContent)
# Some dependencies declare an old cmake_minimum_required; let newer CMake accept them.
set(CMAKE_POLICY_VERSION_MINIMUM 3.5)

FetchContent_Declare(
  nlohmann_json
  URL https://github.com/nlohmann/json/releases/download/v3.12.0/json.tar.xz
  URL_HASH SHA256=42f6e95cad6ec532fd372391373363b62a14af6d771056dbfc86160e6dfff7aa
  DOWNLOAD_EXTRACT_TIMESTAMP ON)

set(USE_TLS OFF CACHE BOOL "" FORCE)  # nginx terminates HTTPS in front of the game server
set(USE_ZLIB OFF CACHE BOOL "" FORCE)
set(IXWEBSOCKET_INSTALL OFF CACHE BOOL "" FORCE)
FetchContent_Declare(
  ixwebsocket
  GIT_REPOSITORY https://github.com/machinezone/IXWebSocket.git
  GIT_TAG v11.4.6
  GIT_SHALLOW ON)

FetchContent_MakeAvailable(nlohmann_json ixwebsocket)

# ---------------------------------------------------------------------------
# Our code
# ---------------------------------------------------------------------------
function(sauna_warnings target)
  target_compile_options(${target} PRIVATE -Wall -Wextra -Wpedantic -Wshadow -Wconversion -Werror)
  if(SAUNA_SANITIZE)
    target_compile_options(${target} PRIVATE -fsanitize=address,undefined -fno-omit-frame-pointer)
    target_link_options(${target} PRIVATE -fsanitize=address,undefined)
  endif()
endfunction()

# The engine and the games: no networking, so everything here is unit-testable.
add_library(sauna_core
  src/config.cpp
  src/engine/fixed_step.cpp
  src/engine/room.cpp
  src/games/sandbox.cpp)
target_include_directories(sauna_core PUBLIC src)
target_link_libraries(sauna_core PUBLIC nlohmann_json::nlohmann_json)
sauna_warnings(sauna_core)

add_executable(sauna_game src/main.cpp src/net/ws_server.cpp)
target_link_libraries(sauna_game PRIVATE sauna_core ixwebsocket)
sauna_warnings(sauna_game)

if(SAUNA_BUILD_TESTS)
  FetchContent_Declare(
    doctest
    GIT_REPOSITORY https://github.com/doctest/doctest.git
    GIT_TAG v2.5.2
    GIT_SHALLOW ON)
  FetchContent_MakeAvailable(doctest)

  enable_testing()
  add_executable(sauna_tests
    tests/main.cpp
    tests/config_test.cpp
    tests/event_queue_test.cpp
    tests/fixed_step_test.cpp
    tests/room_test.cpp
    tests/sandbox_test.cpp)
  target_link_libraries(sauna_tests PRIVATE sauna_core doctest::doctest)
  sauna_warnings(sauna_tests)
  add_test(NAME sauna_tests COMMAND sauna_tests)
endif()
