# Run the existing layout printer and preserve a useful error if it fails.
execute_process(COMMAND "${ABI_EXECUTABLE}"
  OUTPUT_VARIABLE actual ERROR_VARIABLE abi_error RESULT_VARIABLE result)
if(NOT result STREQUAL "0")
  message(FATAL_ERROR "The ABI layout program failed (${result}): ${abi_error}")
endif()

# A Windows checkout or executable may use different line endings.
string(REPLACE "\r\n" "\n" actual "${actual}")
if(UPDATE_ABI)
  file(WRITE "${ABI_CONTRACT}" "${actual}")
else()
  file(READ "${ABI_CONTRACT}" expected)
  string(REPLACE "\r\n" "\n" expected "${expected}")
  if(NOT actual STREQUAL expected)
    message(FATAL_ERROR "${ABI_CONTRACT} is out of date. Run 'make graph-engine-abi' and commit the result.")
  endif()
endif()
