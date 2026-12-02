cmake_minimum_required(VERSION 3.16)
project(nuit_cpp C CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_C_STANDARD 11)

# Démontre C et C++ dans la même cible : main.cpp appelle une fonction C (greet.c).
add_executable(nuit_cpp src/main.cpp src/greet.c)
