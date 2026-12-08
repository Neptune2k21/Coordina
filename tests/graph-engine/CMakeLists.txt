# Each existing test program becomes a CMake target and a CTest entry.
set(engine_tests
  graph_engine_tests planning_tests numeric_tests duration_tests schedule_tests
  forecast_tests scope_tests staffing_tests action_tests question_tests
)

# Keep assertions active in test programs without conflicting compiler flags.
# These are directory-local copies; the engine's Release settings are preserved.
set(test_flag_variables CMAKE_CXX_FLAGS)
foreach(configuration IN ITEMS Debug Release RelWithDebInfo MinSizeRel
    ${CMAKE_CONFIGURATION_TYPES} ${CMAKE_BUILD_TYPE})
  string(TOUPPER "${configuration}" configuration_upper)
  list(APPEND test_flag_variables "CMAKE_CXX_FLAGS_${configuration_upper}")
endforeach()
list(REMOVE_DUPLICATES test_flag_variables)

foreach(flag_variable IN LISTS test_flag_variables)
  string(REGEX REPLACE "(^|[ \t])[-/]D[ \t]*NDEBUG([ \t]|$)" " "
    ${flag_variable} "${${flag_variable}}")
endforeach()

foreach(test IN LISTS engine_tests)
  add_executable(${test} ${test}.cpp)
  target_link_libraries(${test} PRIVATE coordina_graph_objects)
  add_test(NAME ${test} COMMAND ${test})
endforeach()

# Compare the compiler's ABI layout with the contract used by the C# tests.
add_executable(abi_layout abi_layout.cpp)
target_link_libraries(abi_layout PRIVATE coordina_graph_objects)
set(abi_contract "${CMAKE_CURRENT_SOURCE_DIR}/../../contracts/graph-engine-abi.json")
set(abi_check_script "${CMAKE_CURRENT_SOURCE_DIR}/check_abi.cmake")

add_test(NAME graph_engine_abi COMMAND ${CMAKE_COMMAND}
  "-DABI_EXECUTABLE=$<TARGET_FILE:abi_layout>"
  "-DABI_CONTRACT=${abi_contract}"
  "-DABI_ACTUAL=${CMAKE_CURRENT_BINARY_DIR}/graph-engine-abi.json"
  -P "${abi_check_script}")
set_tests_properties(graph_engine_abi PROPERTIES LABELS abi)

# Updating the contract remains an explicit developer command.
add_custom_target(graph_engine_abi_update
  COMMAND ${CMAKE_COMMAND}
    "-DABI_EXECUTABLE=$<TARGET_FILE:abi_layout>"
    "-DABI_CONTRACT=${abi_contract}"
    -DUPDATE_ABI=ON -P "${abi_check_script}"
  DEPENDS abi_layout VERBATIM)

# Benchmarks and the simulation lab are built only when requested.
add_executable(graph_engine_benchmarks EXCLUDE_FROM_ALL graph_engine_benchmarks.cpp)
target_link_libraries(graph_engine_benchmarks PRIVATE coordina_graph_objects)
string(REPLACE " " ";" benchmark_sizes "${COORDINA_GRAPH_BENCHMARK_SIZES}")
add_custom_target(graph_engine_benchmark
  COMMAND graph_engine_benchmarks ${benchmark_sizes}
  DEPENDS graph_engine_benchmarks USES_TERMINAL VERBATIM)

add_executable(lab EXCLUDE_FROM_ALL lab.cpp)
target_link_libraries(lab PRIVATE coordina_graph_objects)
add_custom_target(graph_engine_lab
  COMMAND lab DEPENDS lab USES_TERMINAL VERBATIM)
