# Build stage: compiler, CMake and git (FetchContent downloads the libraries).
FROM debian:trixie-slim AS build
RUN apt-get update \
 && apt-get install -y --no-install-recommends build-essential cmake git ca-certificates \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY . .
RUN cmake --preset release && cmake --build --preset release -j"$(nproc)"

# Runtime stage: just the binary, run as an unprivileged user.
FROM debian:trixie-slim
RUN useradd --system --no-create-home game
COPY --from=build /src/build/release/sauna_game /usr/local/bin/sauna_game
USER game
EXPOSE 4000
CMD ["sauna_game"]
