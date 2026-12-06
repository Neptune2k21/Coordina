cmake_minimum_required(VERSION 3.21)

project(CoordinaGraphEngine LANGUAGES CXX)
set(CMAKE_CXX_EXTENSIONS OFF)

# The API needs the library only; make enables the tests and tools explicitly.
option(BUILD_TESTING "Build native graph engine tests and tools" OFF)
option(COORDINA_GRAPH_SANITIZE "Enable Linux AddressSanitizer and UBSan checks" OFF)

# Find the threading support available on this computer.
find_package(Threads REQUIRED)

# Collect the C++ source files, including those in subdirectories.
file(GLOB_RECURSE engine_sources CONFIGURE_DEPENDS
  "src/*.cpp"
)

# Compile once and reuse these objects in the library, tests and tools.
# Internal C++ functions need not be exported from the Windows DLL for tests.
add_library(coordina_graph_objects OBJECT ${engine_sources})
set_target_properties(coordina_graph_objects PROPERTIES POSITION_INDEPENDENT_CODE ON)

# Settings marked PUBLIC also apply to the tests that use these objects.
target_compile_features(coordina_graph_objects PUBLIC cxx_std_20)
target_include_directories(coordina_graph_objects PUBLIC include src)
target_link_libraries(coordina_graph_objects PUBLIC Threads::Threads)

# Keep the warning checks previously supplied by the Makefile.
if(MSVC)
  target_compile_options(coordina_graph_objects PUBLIC /W4 /WX /permissive-)
else()
  target_compile_options(coordina_graph_objects PUBLIC -Wall -Wextra -Wpedantic -Werror)
endif()

if(COORDINA_GRAPH_SANITIZE)
  if(NOT CMAKE_SYSTEM_NAME STREQUAL "Linux")
    message(FATAL_ERROR "The AddressSanitizer and UBSan suite requires Linux with GCC or Clang.")
  endif()
  target_compile_options(coordina_graph_objects PUBLIC
    -O1 -g -fno-omit-frame-pointer -fsanitize=address,undefined -fno-sanitize-recover=all)
  target_link_options(coordina_graph_objects PUBLIC -fsanitize=address,undefined)
endif()

# Link the compiled objects into the library loaded by .NET.
add_library(coordina_graph_engine SHARED)
target_link_libraries(coordina_graph_engine PRIVATE coordina_graph_objects)

# Keep the library in a predictable folder for the .NET build to copy.
# $<CONFIG> becomes the configuration name, such as Debug or Release.
set_target_properties(coordina_graph_engine PROPERTIES
  RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin/$<CONFIG>"
  LIBRARY_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/bin/$<CONFIG>"
)

if(BUILD_TESTING)
  include(CTest)
  add_subdirectory("${CMAKE_CURRENT_SOURCE_DIR}/../../tests/graph-engine" tests)
endif()
