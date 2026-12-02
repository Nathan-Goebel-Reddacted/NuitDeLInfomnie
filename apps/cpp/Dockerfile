FROM gcc:13
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends cmake \
    && rm -rf /var/lib/apt/lists/*
COPY . .
RUN cmake -S . -B build && cmake --build build
CMD ["./build/nuit_cpp"]
