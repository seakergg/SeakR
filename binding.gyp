{
  "targets": [{
    "target_name": "desktop_control",
    "sources": ["native/desktop_control.cc"],
    "include_dirs": ["<!@(node -p \"require('node-addon-api').include\")"],
    "dependencies": ["<!(node -p \"require('node-addon-api').gyp\")"],
    "defines": ["NAPI_DISABLE_CPP_EXCEPTIONS"],
    "conditions": [
      ["OS=='mac'", {"link_settings": {"libraries": ["-framework ApplicationServices"]}}],
      ["OS=='win'", {"msvs_settings": {"VCCLCompilerTool": {"ExceptionHandling": 1, "AdditionalOptions": ["/std:c++17"]}}}],
      ["OS=='linux'", {"defines": ["SEAKR_DESKTOP_UNSUPPORTED"]}]
    ]
  }]
}