#include <iostream>

extern "C" const char *greet();

int main() {
    std::cout << greet() << std::endl;
    return 0;
}
