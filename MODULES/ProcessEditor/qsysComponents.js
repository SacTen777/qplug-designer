// qsysComponents.js – embeddable Q-SYS components (GetComponents) + audio pin rules
// Source: help.qsys.com/DeveloperHelp/Content/Standards_Definitions/Embedded_Components.htm
// p = properties: k = Lua name, q = QDS name, ty = type (integer|float|boolean|string),
//                 d = default, r = supported range or values, no = notes (optional)
// pi/po = audio pin rule: none | one | mc (multi_channel_type/count) | n_inputs | n_outputs |
//         n_channels | n_rooms | crossfade | bands (crossover) | taps (delay)
var QSYS_PROCESS_COMPONENTS = [
 {
  "n": "Active Matrix Surround Decoder",
  "t": "active_matrix_surround_decoder",
  "c": "audio",
  "p": [],
  "pi": "one",
  "po": "one"
 },
 {
  "n": "All-Pass Filter",
  "t": "filter_allpass",
  "c": "audio",
  "p": [
   {
    "k": "filter_order",
    "q": "Filter Order",
    "ty": "integer",
    "d": "2",
    "r": "1 - First order 2 - Second Order"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Audio Player",
  "t": "audio_file_player",
  "c": "audio",
  "p": [
   {
    "k": "n_channels",
    "q": "Track Count",
    "ty": "integer",
    "d": "2",
    "r": "1 to 128",
    "no": "This affects the number of Audio Player Tracks counted against a design"
   },
   {
    "k": "player_name",
    "q": "Player Name",
    "ty": "string",
    "d": "no default value",
    "r": "",
    "no": "This is for aesthetics in designer and not required in this case"
   },
   {
    "k": "b_playlist",
    "q": "Playlist Capable",
    "ty": "boolean",
    "d": "false",
    "r": ""
   }
  ],
  "pi": "none",
  "po": "n_channels"
 },
 {
  "n": "Audio Recorder",
  "t": "audio_file_recorder2",
  "c": "audio",
  "p": [
   {
    "k": "n_channels",
    "q": "Track Count",
    "ty": "integer",
    "d": "2",
    "r": "1 to 4",
    "no": "This affects the number of Audio Recorder Channels counted against a design"
   }
  ],
  "pi": "n_channels",
  "po": "none"
 },
 {
  "n": "Auto-Pan Effect",
  "t": "effect_autopan",
  "c": "audio",
  "p": [
   {
    "k": "io_config",
    "q": "I/O Configuration",
    "ty": "integer",
    "d": "0",
    "r": "0 - Mono In/Stereo Out 1 - Stereo In/Stereo Out"
   }
  ],
  "pi": "one",
  "po": "one"
 },
 {
  "n": "Automatic Gain Control",
  "t": "leveler",
  "c": "audio",
  "p": [
   {
    "k": "b_has_sidechain",
    "q": "Side Chain Input",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "detector_time",
    "q": "Detector Time",
    "ty": "float",
    "d": "0.005",
    "r": "0 - Use Control 0.005 - 5ms 0.01 - 10ms 0.02 - 20ms 0.05 - 50ms"
   },
   {
    "k": "bypass_mode",
    "q": "Bypass Gain Meter",
    "ty": "integer",
    "d": "0",
    "r": "0 - Active 1 - Inactive"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Band-Pass Filter",
  "t": "filter_bandpass",
  "c": "audio",
  "p": [
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Band-Stop Filter",
  "t": "filter_bandstop",
  "c": "audio",
  "p": [
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Bin Loop",
  "t": "binloop",
  "c": "audio",
  "p": [
   {
    "k": "n_outputs",
    "q": "Output Count",
    "ty": "integer",
    "d": "1",
    "r": "0 to 128",
    "no": "This affects the number of Audio Player Tracks counted against a design."
   }
  ],
  "pi": "none",
  "po": "n_outputs"
 },
 {
  "n": "Chorus Effect",
  "t": "effect_chorus",
  "c": "audio",
  "p": [
   {
    "k": "io_config",
    "q": "I/O Configuration",
    "ty": "integer",
    "d": "0",
    "r": "0 - Mono In/Mono Out 1 - Mono In/Stereo Out 2 - Stereo In/Stereo Out"
   },
   {
    "k": "max_delay",
    "q": "Max Delay (Seconds)",
    "ty": "float",
    "d": "0.1",
    "r": ".001 - 1"
   }
  ],
  "pi": "one",
  "po": "one"
 },
 {
  "n": "Cinema Pink Noise Generator",
  "t": "pink_cinema",
  "c": "audio",
  "p": [
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "none",
  "po": "mc"
 },
 {
  "n": "Compressor",
  "t": "compressor",
  "c": "audio",
  "p": [
   {
    "k": "b_has_sidechain",
    "q": "Side Chain Input",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "detector_time",
    "q": "Detector Time",
    "ty": "float",
    "d": "0.005",
    "r": "0 - Use Control 0.005 - 5ms 0.01 - 10ms 0.02 - 20ms 0.05 - 50ms"
   },
   {
    "k": "bypass_mode",
    "q": "Bypass Gain Meter",
    "ty": "integer",
    "d": "0",
    "r": "0 - Active 1 - Inactive"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Continuous Ambient Compensator",
  "t": "ambient_compensator_continuous_2",
  "c": "audio",
  "p": [
   {
    "k": "subsample_factor",
    "q": "Audio Bandwidth",
    "ty": "integer",
    "d": "8",
    "r": "1 - 20kHz 2 - 10kHz 4 - 5kHz 8 - 2.5kHz 16 - 1.25kHz"
   },
   {
    "k": "microphone_filter",
    "q": "Microphone Filter",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "relative_venue_size",
    "q": "Relative Venue Size",
    "ty": "integer",
    "d": "4",
    "r": "1 - 10"
   },
   {
    "k": "detector_time",
    "q": "Detector Time Constant",
    "ty": "integer",
    "d": "1",
    "r": "0 - Use Control 1 - 1s 10 - 10s 60 - 60s"
   }
  ],
  "pi": "one",
  "po": "one"
 },
 {
  "n": "Crossfader",
  "t": "crossfader",
  "c": "audio",
  "p": [
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "crossfade",
  "po": "mc"
 },
 {
  "n": "Crossover",
  "t": "crossover",
  "c": "audio",
  "p": [
   {
    "k": "max_slope",
    "q": "Max Slope",
    "ty": "integer",
    "d": "48",
    "r": "12, 24, 36, 48, 60, 72, 84, 96",
    "no": "Measured in dB / Octave"
   },
   {
    "k": "n_bands",
    "q": "Band Count",
    "ty": "integer",
    "d": "3",
    "r": "2 - 6",
    "no": "Changing this property will change audio pin and control names.\n2 - High, Low\n3 - High, Mid, Low\n4 - High, Mid-High, Mid, Low\n5 - High, Mid-High, Mid, Low, Sub\n6 - High, Mid-High, Mid, Low-Mid, Low, Sub"
   },
   {
    "k": "highpass_low_band",
    "q": "Highpass Low Band",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "lowpass_high_band",
    "q": "Lowpass High Band",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "bands"
 },
 {
  "n": "Delay",
  "t": "delay",
  "c": "audio",
  "p": [
   {
    "k": "n_taps",
    "q": "Tap Count",
    "ty": "integer",
    "d": "1",
    "r": "1 - 512"
   },
   {
    "k": "max_delay",
    "q": "Max Delay (Seconds)",
    "ty": "float",
    "d": "0.5",
    "r": "0.001 - 60"
   },
   {
    "k": "delay_type",
    "q": "Delay Type",
    "ty": "integer",
    "d": "0",
    "r": "0 - Standard 1 - Fractional 2 - Crossfaded"
   },
   {
    "k": "linear_tap_gain",
    "q": "Tap Gain",
    "ty": "integer",
    "d": "0",
    "r": "0 - Standard 1 - Linear 2 - X-Fade -3dB 3 - X-Fade -6dB"
   },
   {
    "k": "distance_ctrls",
    "q": "Distance Controls",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "mc",
  "po": "taps"
 },
 {
  "n": "Delay Effect",
  "t": "effect_delay",
  "c": "audio",
  "p": [
   {
    "k": "io_config",
    "q": "I/O Configuration",
    "ty": "integer",
    "d": "0",
    "r": "0 - Mono In/Mono Out 1 - Mono In/Stereo Out 2 - Stereo In/Stereo Out"
   },
   {
    "k": "max_delay",
    "q": "Max Delay (Seconds)",
    "ty": "float",
    "d": "1",
    "r": ".001 - 60"
   }
  ],
  "pi": "one",
  "po": "one"
 },
 {
  "n": "Delay Matrix Mixer",
  "t": "delay_matrix",
  "c": "audio",
  "p": [
   {
    "k": "n_inputs",
    "q": "Input Count",
    "ty": "integer",
    "d": "8",
    "r": "1 - 512"
   },
   {
    "k": "n_outputs",
    "q": "Output Count",
    "ty": "integer",
    "d": "8",
    "r": "1 - 512"
   },
   {
    "k": "max_delay",
    "q": "Max Delay (Seconds)",
    "ty": "float",
    "d": "0.5",
    "r": "0.001 - 60"
   },
   {
    "k": "delay_type",
    "q": "Delay type",
    "ty": "integer",
    "d": "0",
    "r": "0 - Standard 1 - Fractional 2 - Crossfaded"
   },
   {
    "k": "linear_gain",
    "q": "Gain Type",
    "ty": "integer",
    "d": "0",
    "r": "0 - Standard 1 - Linear 2 - X-Fade -3dB 3 - X-Fade -6dB"
   },
   {
    "k": "label_controls",
    "q": "Label Controls",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "input_gain",
    "q": "Input Gain",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "n_inputs",
  "po": "n_outputs"
 },
 {
  "n": "Dual-Shelf Equalizer",
  "t": "equalizer_shelving_dual",
  "c": "audio",
  "p": [
   {
    "k": "filter_slope",
    "q": "Filter Slope",
    "ty": "integer",
    "d": "12",
    "r": "6 - 6dB/Octave 12 - 12dB/Octave"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Expander",
  "t": "expander",
  "c": "audio",
  "p": [
   {
    "k": "b_has_sidechain",
    "q": "Side Chain Input",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "detector_time",
    "q": "Detector Time",
    "ty": "float",
    "d": "0.005",
    "r": "0 - Use Control 0.005 - 5ms 0.01 - 10ms 0.02 - 20ms 0.05 - 50ms"
   },
   {
    "k": "bypass_mode",
    "q": "Bypass Gain Meter",
    "ty": "integer",
    "d": "0",
    "r": "0 - Active 1 - Inactive"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "FIR Custom Filter",
  "t": "filter_fir",
  "c": "audio",
  "p": [
   {
    "k": "n_taps",
    "q": "Coefficient Count",
    "ty": "integer",
    "d": "384",
    "r": "4 - 16384",
    "no": "Ensure that the Coefficient Count equals the number of coefficients (FIR taps) in your FIR coefficients configuration"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "FIR High-Pass Filter",
  "t": "filter_highpass_fir",
  "c": "audio",
  "p": [
   {
    "k": "bandwidth",
    "q": "Transition Bandwidth",
    "ty": "float",
    "d": "1",
    "r": "1 - 1 Octave 0.5 - 1/2 Octave 0.25 - 1/4 Octave",
    "no": "Custom is not supported as an embedded component"
   },
   {
    "k": "attenuation",
    "q": "Stopband Attenuation",
    "ty": "integer",
    "d": "100",
    "r": "40, 60, 80, 100",
    "no": "Custom is not supported as an embedded component"
   },
   {
    "k": "phase_type",
    "q": "Phase Response",
    "ty": "integer",
    "d": "1",
    "r": "0 - Minimum Phase 1 - Linear Phase"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "FIR Low-Pass Filter",
  "t": "filter_lowpass_fir",
  "c": "audio",
  "p": [
   {
    "k": "bandwidth",
    "q": "Transition Bandwidth",
    "ty": "float",
    "d": "1",
    "r": "1 - 1 Octave 0.5 - 1/2 Octave 0.25 - 1/4 Octave",
    "no": "Custom is not supported as an embedded component"
   },
   {
    "k": "attenuation",
    "q": "Stopband Attenuation",
    "ty": "integer",
    "d": "100",
    "r": "40, 60, 80, 100",
    "no": "Custom is not supported as an embedded component"
   },
   {
    "k": "phase_type",
    "q": "Phase Response",
    "ty": "integer",
    "d": "1",
    "r": "0 - Minimum Phase 1 - Linear Phase"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Flanger Effect",
  "t": "effect_flange",
  "c": "audio",
  "p": [
   {
    "k": "io_config",
    "q": "I/O Configuration",
    "ty": "integer",
    "d": "0",
    "r": "0 - Mono In/Mono Out 1 - Mono In/Stereo Out 2 - Stereo In/Stereo Out"
   },
   {
    "k": "max_delay",
    "q": "Max Delay (Seconds)",
    "ty": "float",
    "d": "0.1",
    "r": ".001 - 1"
   }
  ],
  "pi": "one",
  "po": "one"
 },
 {
  "n": "Flattop Graphic Equalizer",
  "t": "equalizer_graphic_flattop",
  "c": "audio",
  "p": [
   {
    "k": "n_bands",
    "q": "Band Count",
    "ty": "integer",
    "d": "11",
    "r": "6, 11, 16, 31, 61"
   },
   {
    "k": "transition_bandwidth",
    "q": "Transition Bandwidth",
    "ty": "float",
    "d": "0.0833333333333333",
    "r": "0.0833333333333333, 0.166666666666667, 0.333333333333333, 0.5, 1",
    "no": "Measured in fraction of an Octave\nExample: 0.0833333333333333 = 1/12 Octave"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Flattop Parametric Equalizer",
  "t": "equalizer_parametric_flattop",
  "c": "audio",
  "p": [
   {
    "k": "n_bands",
    "q": "Band Count",
    "ty": "integer",
    "d": "4",
    "r": "1 - 32"
   },
   {
    "k": "minimum_transition_bandwidth",
    "q": "Minimum Transition Bandwidth",
    "ty": "float",
    "d": "0.0833333333333333",
    "r": "0.0833333333333333, 0.166666666666667, 0.333333333333333, 0.5, 1",
    "no": "Measured in fraction of an Octave\nExample: 0.0833333333333333 = 1/12 Octave"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Gain",
  "t": "gain",
  "c": "audio",
  "p": [
   {
    "k": "max_gain",
    "q": "Max Gain (dB)",
    "ty": "integer",
    "d": "20",
    "r": "-100 - 20"
   },
   {
    "k": "min_gain",
    "q": "Min Gain (dB)",
    "ty": "integer",
    "d": "-100",
    "r": "-100 - 20"
   },
   {
    "k": "enable_stepper",
    "q": "Enable Ramp Controls",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "step_mode",
    "q": "Mode",
    "ty": "integer",
    "d": "0",
    "r": "0 - Continuous 1 - Discrete",
    "no": "Only Used when Enable Ramp Controls is set to true"
   },
   {
    "k": "num_steps",
    "q": "Number of Steps",
    "ty": "integer",
    "d": "8",
    "r": "3 - 100",
    "no": "Only Used when Enable Ramp Controls is set to true and Mode is set to Discrete"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Gain Ramp",
  "t": "ramp",
  "c": "audio",
  "p": [
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Gain-Sharing Automatic Mic Mixer",
  "t": "auto_mixer",
  "c": "audio",
  "p": [
   {
    "k": "n_channels",
    "q": "Channels",
    "ty": "integer",
    "d": "8",
    "r": "2 - 512"
   },
   {
    "k": "output_choice",
    "q": "Outputs",
    "ty": "integer",
    "d": "3",
    "r": "1 - Mix Only 2 - Channel Only 3 - Mix and Channel"
   },
   {
    "k": "sidechain_filter",
    "q": "Side-Cain Filter",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "detector_time",
    "q": "Detector Time",
    "ty": "float",
    "d": "0.005",
    "r": "0 - Use Control 0.005 - 5ms 0.01 - 10ms 0.02 - 20ms 0.05 - 50ms"
   }
  ],
  "pi": "n_channels",
  "po": "one"
 },
 {
  "n": "Gate",
  "t": "gate",
  "c": "audio",
  "p": [
   {
    "k": "b_has_sidechain",
    "q": "Side Chain Input",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "detector_time",
    "q": "Detector Time",
    "ty": "float",
    "d": "0.005",
    "r": "0 - Use Control 0.005 - 5ms 0.01 - 10ms 0.02 - 20ms 0.05 - 50ms"
   },
   {
    "k": "bypass_mode",
    "q": "Bypass Gain Meter",
    "ty": "integer",
    "d": "0",
    "r": "0 - Active 1 - Inactive"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Gated Ambient Compensator",
  "t": "ambient_compensator_gated_2",
  "c": "audio",
  "p": [
   {
    "k": "microphone_filter",
    "q": "Microphone Filter",
    "ty": "boolean",
    "d": "true",
    "r": ""
   }
  ],
  "pi": "one",
  "po": "one"
 },
 {
  "n": "Gating Automatic Mic Mixer",
  "t": "auto_mixer_gating_adaptive",
  "c": "audio",
  "p": [
   {
    "k": "n_channels",
    "q": "Channels",
    "ty": "integer",
    "d": "8",
    "r": "2 - 512"
   },
   {
    "k": "output_choice",
    "q": "Outputs",
    "ty": "integer",
    "d": "3",
    "r": "1 - Mix Only 2 - Channel Only 3 - Mix and Channel"
   },
   {
    "k": "sidechain_filter",
    "q": "Side-Cain Filter",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "show_advanced_controls",
    "q": "Show Advanced Controls",
    "ty": "boolean",
    "d": "false",
    "r": ""
   }
  ],
  "pi": "n_channels",
  "po": "one"
 },
 {
  "n": "Gating Automatic Mic Mixer (Legacy)",
  "t": "auto_mixer_gated",
  "c": "audio",
  "p": [
   {
    "k": "n_channels",
    "q": "Channels",
    "ty": "integer",
    "d": "8",
    "r": "2 - 512"
   },
   {
    "k": "output_choice",
    "q": "Outputs",
    "ty": "integer",
    "d": "3",
    "r": "1 - Mix Only 2 - Channel Only 3 - Mix and Channel"
   },
   {
    "k": "sidechain_filter",
    "q": "Side-Cain Filter",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "show_advanced_controls",
    "q": "Show Advanced Controls",
    "ty": "boolean",
    "d": "false",
    "r": ""
   }
  ],
  "pi": "n_channels",
  "po": "one"
 },
 {
  "n": "Graphic Equalizer",
  "t": "equalizer_graphic",
  "c": "audio",
  "p": [
   {
    "k": "n_bands",
    "q": "Band Count",
    "ty": "integer",
    "d": "11",
    "r": "6, 11, 16, 31, 61"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "High-Pass Filter",
  "t": "filter_highpass",
  "c": "audio",
  "p": [
   {
    "k": "max_slope",
    "q": "Max Slope",
    "ty": "integer",
    "d": "24",
    "r": "12, 24, 36, 48, 60, 72, 84, 96",
    "no": "Measured in dB / Octave"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "High-Shelf Equalizer",
  "t": "equalizer_shelving_high",
  "c": "audio",
  "p": [
   {
    "k": "filter_slope",
    "q": "Filter Slope",
    "ty": "integer",
    "d": "12",
    "r": "6 - 6dB/Octave 12 - 12dB/Octave"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "IO Monitor",
  "t": "io_monitor",
  "c": "audio",
  "p": [],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "Level Meter",
  "t": "meter2",
  "c": "audio",
  "p": [
   {
    "k": "meter_type",
    "q": "Meter Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - True Peak/RMS 2 - Peak Program 3 - True Peak/RMS - dB-Linear"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "mc",
  "po": "none"
 },
 {
  "n": "Loop Player",
  "t": "loop_player",
  "c": "audio",
  "p": [
   {
    "k": "io_config",
    "q": "Time Source",
    "ty": "integer",
    "d": "0",
    "r": "0 - GPS 1 - LTC 2 - None 3 - GPS External 4 - PTP"
   },
   {
    "k": "frame_rate",
    "q": "Frame Rate(fps)",
    "ty": "float",
    "d": "29.97002997003",
    "r": "29.97002997003 30 25 24",
    "no": "Only used when Time Source is set to LTC"
   },
   {
    "k": "n_channels",
    "q": "Output Count",
    "ty": "integer",
    "d": "8",
    "r": "1 to 128",
    "no": "This affects the number of Audio Player Tracks counted against a design"
   },
   {
    "k": "buffer_adjustment",
    "q": "Buffer Adjustment",
    "ty": "float",
    "d": "1",
    "r": "0.1 to 1"
   },
   {
    "k": "utc_offset_rw",
    "q": "User UTC",
    "ty": "boolean",
    "d": "false",
    "r": "",
    "no": "Only used when Time Source is set to PTP"
   }
  ],
  "pi": "none",
  "po": "n_channels"
 },
 {
  "n": "Low-Pass Filter",
  "t": "filter_lowpass",
  "c": "audio",
  "p": [
   {
    "k": "max_slope",
    "q": "Max Slope",
    "ty": "integer",
    "d": "24",
    "r": "12, 24, 36, 48, 60, 72, 84, 96",
    "no": "Measured in dB / Octave"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Low-Shelf Equalizer",
  "t": "equalizer_shelving_low",
  "c": "audio",
  "p": [
   {
    "k": "filter_slope",
    "q": "Filter Slope",
    "ty": "integer",
    "d": "12",
    "r": "6 - 6dB/Octave 12 - 12dB/Octave"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Matrix Mixer",
  "t": "mixer",
  "c": "audio",
  "p": [
   {
    "k": "n_inputs",
    "q": "Mono",
    "ty": "integer",
    "d": "8",
    "r": "1 - 512*",
    "no": "Number of total input channels between mono and stereo must be equal or less than 512"
   },
   {
    "k": "n_stereo_inputs",
    "q": "Stereo",
    "ty": "integer",
    "d": "0",
    "r": "1 - 256*",
    "no": "Number of total input channels between mono and stereo must be equal or less than 512"
   },
   {
    "k": "n_outputs",
    "q": "Mono",
    "ty": "integer",
    "d": "8",
    "r": "1 - 512*",
    "no": "Number of total output channels between mono and stereo must be equal or less than 512"
   },
   {
    "k": "n_stereo_outputs",
    "q": "Stereo",
    "ty": "integer",
    "d": "0",
    "r": "1 - 256*",
    "no": "Number of total output channels between mono and stereo must be equal or less than 512"
   },
   {
    "k": "input_bank_strategy",
    "q": "Input Bank Size",
    "ty": "integer",
    "d": "1",
    "r": "0 - Not Banked 1 - Automatic 2 - 1 Channel 3 - 16 Channel 4 - 32 Channel 5 - Custom"
   },
   {
    "k": "input_bank_custom",
    "q": "",
    "ty": "integer",
    "d": "32",
    "r": "1 - 512",
    "no": "Only used when Input bank Size is set to Custom"
   },
   {
    "k": "output_bank_strategy",
    "q": "Output Bank Size",
    "ty": "integer",
    "d": "1",
    "r": "0 - Not Banked 1 - Automatic 2 - 1 Channel 3 - 16 Channel 4 - 32 Channel 5 - Custom"
   },
   {
    "k": "output_bank_custom",
    "q": "",
    "ty": "integer",
    "d": "32",
    "r": "1 - 512",
    "no": "Only used when Output bank Size is set to Custom"
   },
   {
    "k": "n_cues",
    "q": "Cue Bus Count",
    "ty": "integer",
    "d": "0",
    "r": "0 - 511*",
    "no": "Each Cue counts as an output for counting against the max 512 output channels"
   },
   {
    "k": "n_vca_groups",
    "q": "VCA Groups",
    "ty": "integer",
    "d": "0",
    "r": "0 - 16"
   },
   {
    "k": "matrix_panner",
    "q": "2-D Matrix Panner",
    "ty": "boolean",
    "d": "false",
    "r": "",
    "no": "Available only when there are no stereo inputs or outputs"
   },
   {
    "k": "spatializer_normalization",
    "q": "Panner Normalization",
    "ty": "integer",
    "d": "0",
    "r": "0 - Constant Voltage 1 - Constant Power",
    "no": "Only used when 2-D Matrix Panner is set to true"
   },
   {
    "k": "pan_strategy",
    "q": "Pan Controls",
    "ty": "integer",
    "d": "1",
    "r": "0 - No Pan Controls 1 - Pan Per Input 2 - Pan Per Crosspoint",
    "no": "Only can be used when at least one of the Input or Output channels is Stereo"
   },
   {
    "k": "label_controls",
    "q": "Label Controls",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "crosspoint_mute",
    "q": "Crosspoint Mute Controls",
    "ty": "boolean",
    "d": "false",
    "r": "",
    "no": "Only used when 2-D Matrix Panner is set to false"
   },
   {
    "k": "crosspoint_solo",
    "q": "Crosspoint Solo Controls",
    "ty": "boolean",
    "d": "false",
    "r": "",
    "no": "Only used when 2-D Matrix Panner is set to false"
   },
   {
    "k": "crosspoint_gain_type",
    "q": "Crosspoint Gain Type",
    "ty": "integer",
    "d": "0",
    "r": "0 - Standard 1 - X-Fade -3dB 2 - X-Fade -6dB"
   }
  ],
  "pi": "n_inputs",
  "po": "n_outputs"
 },
 {
  "n": "MDA Player",
  "t": "mda_player",
  "c": "audio",
  "p": [
   {
    "k": "file_source",
    "q": "File Source",
    "ty": "integer",
    "d": "1",
    "r": "0 - Local 1 - HTTP"
   },
   {
    "k": "n_channels",
    "q": "Output Count",
    "ty": "integer",
    "d": "8",
    "r": "1 to 128"
   }
  ],
  "pi": "none",
  "po": "n_channels"
 },
 {
  "n": "Notch Feedback Controller",
  "t": "feedback_canceler_notch",
  "c": "audio",
  "p": [
   {
    "k": "max_filter_count",
    "q": "Max Filter Count",
    "ty": "integer",
    "d": "32",
    "r": "8 - 32"
   }
  ],
  "pi": "one",
  "po": "one"
 },
 {
  "n": "Notch Filter",
  "t": "filter_notch",
  "c": "audio",
  "p": [
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Parametric Equalizer",
  "t": "equalizer_parametric",
  "c": "audio",
  "p": [
   {
    "k": "n_bands",
    "q": "Band Count",
    "ty": "integer",
    "d": "4",
    "r": "1 - 32"
   },
   {
    "k": "bandwidth_q_factor",
    "q": "Bandwidth or Q-Factor",
    "ty": "integer",
    "d": "0",
    "r": "0 - Bandwidth 1 - Q-Factor 2 - Both"
   },
   {
    "k": "high_precision",
    "q": "High Precision",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Peak Limiter",
  "t": "limiter_peak",
  "c": "audio",
  "p": [
   {
    "k": "b_has_sidechain",
    "q": "Side Chain Input",
    "ty": "boolean",
    "d": "false",
    "r": ""
   },
   {
    "k": "detector_time",
    "q": "Detector Time",
    "ty": "float",
    "d": "0.005",
    "r": "0 - Use Control 0.005 - 5ms 0.01 - 10ms 0.02 - 20ms 0.05 - 50ms"
   },
   {
    "k": "bypass_mode",
    "q": "Bypass Gain Meter",
    "ty": "integer",
    "d": "0",
    "r": "0 - Active 1 - Inactive"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "Pink Noise Generator",
  "t": "pink",
  "c": "audio",
  "p": [
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "none",
  "po": "mc"
 },
 {
  "n": "Pitch Shifter Effect",
  "t": "effect_pitch",
  "c": "audio",
  "p": [
   {
    "k": "io_config",
    "q": "I/O Configuration",
    "ty": "integer",
    "d": "0",
    "r": "0 - Mono In/Mono Out 1 - Mono In/Stereo Out 2 - Stereo In/Stereo Out"
   },
   {
    "k": "max_delay",
    "q": "Max Delay (ms)",
    "ty": "integer",
    "d": "1",
    "r": "1 - 100"
   }
  ],
  "pi": "one",
  "po": "one"
 },
 {
  "n": "Priority Ducker",
  "t": "priority_ducker",
  "c": "audio",
  "p": [
   {
    "k": "n_channels",
    "q": "Channels",
    "ty": "integer",
    "d": "8",
    "r": "1 - 512"
   },
   {
    "k": "detector_time",
    "q": "Detector Time",
    "ty": "float",
    "d": "0.005",
    "r": "0 - Use Control 0.005 - 5ms 0.01 - 10ms 0.02 - 20ms 0.05 - 50ms"
   },
   {
    "k": "bypass_mode",
    "q": "Bypass Gain Meter",
    "ty": "integer",
    "d": "0",
    "r": "0 - Active 1 - Inactive"
   }
  ],
  "pi": "n_channels",
  "po": "one"
 },
 {
  "n": "Responsalyzer",
  "t": "responsalyzer",
  "c": "audio",
  "p": [
   {
    "k": "n_bands",
    "q": "RTA Bandwidth",
    "ty": "integer",
    "d": "121",
    "r": "11 - 1 Octave 31 - 1/3 Octave 61 - 1/6 Octave 121 - 1/12 Octave 241 - 1/24 Octave"
   },
   {
    "k": "n_bins",
    "q": "FFT Size",
    "ty": "integer",
    "d": "16384",
    "r": "512, 1024, 2048, 4096, 8196, 16384, 32768, 65536"
   },
   {
    "k": "time_constant_controls_name",
    "q": "Time Constant Controls",
    "ty": "boolean",
    "d": "false",
    "r": ""
   }
  ],
  "pi": "one",
  "po": "none"
 },
 {
  "n": "Reverb Effect",
  "t": "effect_reverb",
  "c": "audio",
  "p": [
   {
    "k": "io_config",
    "q": "I/O Configuration",
    "ty": "integer",
    "d": "0",
    "r": "0 - Mono In/Stereo Out 1 - Stereo In/Stereo Out"
   },
   {
    "k": "reverb_type",
    "q": "Reverb Type",
    "ty": "integer",
    "d": "0",
    "r": "0 - Lush 1 - Dense"
   }
  ],
  "pi": "one",
  "po": "one"
 },
 {
  "n": "Room Combiner",
  "t": "room_combiner",
  "c": "audio",
  "p": [
   {
    "k": "n_rooms",
    "q": "Rooms",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256"
   },
   {
    "k": "n_walls",
    "q": "Walls",
    "ty": "integer",
    "d": "8",
    "r": "1 - 256"
   },
   {
    "k": "multi_channel_type",
    "q": "Channels",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo"
   },
   {
    "k": "n_bgm",
    "q": "BGM Inputs",
    "ty": "integer",
    "d": "0",
    "r": "0 - 32"
   }
  ],
  "pi": "n_rooms",
  "po": "n_rooms"
 },
 {
  "n": "Router",
  "t": "router_with_output",
  "c": "audio",
  "p": [
   {
    "k": "n_inputs",
    "q": "Input Count",
    "ty": "integer",
    "d": "8",
    "r": "1 - 1024"
   },
   {
    "k": "n_outputs",
    "q": "Output Count",
    "ty": "integer",
    "d": "8",
    "r": "1 - 1024"
   },
   {
    "k": "select_strategy",
    "q": "Selection Controls",
    "ty": "integer",
    "d": "2",
    "r": "0 - Knobs 1 - Combo Boxes 2 - Crosspoint Buttons"
   },
   {
    "k": "output_select",
    "q": "Selection Mode",
    "ty": "integer",
    "d": "0",
    "r": "0 - Source 1 - Destination"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "n_inputs",
  "po": "n_outputs"
 },
 {
  "n": "RTA - Band-Pass",
  "t": "rta_bandpass",
  "c": "audio",
  "p": [
   {
    "k": "n_bands",
    "q": "Bandwidth",
    "ty": "integer",
    "d": "31",
    "r": "11 - 1 Octave 31 - 1/3 Octave 61 - 1/6 Octave 121 - 1/12 Octave 241 - 1/24 Octave"
   }
  ],
  "pi": "one",
  "po": "none"
 },
 {
  "n": "Signal Presence",
  "t": "signal_presence",
  "c": "audio",
  "p": [
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "mc",
  "po": "none"
 },
 {
  "n": "Sine Generator",
  "t": "sine",
  "c": "audio",
  "p": [
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "none",
  "po": "mc"
 },
 {
  "n": "SMPTE LTC Generator",
  "t": "linear_timecode_encoder",
  "c": "audio",
  "p": [],
  "pi": "none",
  "po": "one"
 },
 {
  "n": "SMPTE LTC Reader",
  "t": "linear_timecode_decoder",
  "c": "audio",
  "p": [],
  "pi": "one",
  "po": "none"
 },
 {
  "n": "System Mute",
  "t": "system_mute",
  "c": "audio",
  "p": [],
  "pi": "one",
  "po": "one"
 },
 {
  "n": "Tremolo Effect",
  "t": "effect_tremolo",
  "c": "audio",
  "p": [
   {
    "k": "io_config",
    "q": "I/O Configuration",
    "ty": "integer",
    "d": "0",
    "r": "0 - Mono In/Mono Out 1 - Mono In/Stereo Out 2 - Stereo In/Stereo Out"
   }
  ],
  "pi": "one",
  "po": "one"
 },
 {
  "n": "Weighting Filter",
  "t": "filter_weighting",
  "c": "audio",
  "p": [
   {
    "k": "type",
    "q": "Weighting",
    "ty": "integer",
    "d": "1",
    "r": "1 - ANSI S1.42 A 2 - ANSI S1.42 C"
   },
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   },
   {
    "k": "response_panel_enabled",
    "q": "Enabled",
    "ty": "boolean",
    "d": "true",
    "r": ""
   },
   {
    "k": "response_panel_size",
    "q": "Size",
    "ty": "integer",
    "d": "1",
    "r": "1 - Small 2 - Medium 3 - Large",
    "no": "Only used when Enable is set to true"
   }
  ],
  "pi": "mc",
  "po": "mc"
 },
 {
  "n": "White Noise Generator",
  "t": "white",
  "c": "audio",
  "p": [
   {
    "k": "multi_channel_type",
    "q": "Type",
    "ty": "integer",
    "d": "1",
    "r": "1 - Mono 2 - Stereo 3 - Multi-channel"
   },
   {
    "k": "multi_channel_count",
    "q": "Count",
    "ty": "integer",
    "d": "8",
    "r": "2 - 256",
    "no": "Only used when Type is set to Multi-channel"
   }
  ],
  "pi": "none",
  "po": "mc"
 },
 {
  "n": "Astronomical Clock",
  "t": "sun",
  "c": "control",
  "p": [],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "Blinking LED",
  "t": "blinker",
  "c": "control",
  "p": [
   {
    "k": "io_assignment",
    "q": "Assign component to",
    "ty": "integer",
    "d": "0",
    "r": "0 - Core 1 - I/O Frame",
    "no": "I/O Frame is not supported as an Embedded Component"
   }
  ],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "Color Picker",
  "t": "color_picker",
  "c": "control",
  "p": [
   {
    "k": "color_picker_size",
    "q": "Color Picker Size",
    "ty": "integer",
    "d": "256",
    "r": "160 - 512",
    "no": "This is for aesthetics in designer and not required in this case"
   }
  ],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "Contact List",
  "t": "contact_list",
  "c": "control",
  "p": [],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "Custom Controls",
  "t": "custom_controls",
  "c": "control",
  "p": [
   {
    "k": "type_<1-10>",
    "q": "Type",
    "ty": "integer",
    "d": "0",
    "r": "0 - None 1 - Level fader w/taper (dB ) 2 - Level knob (dB) 3 - Frequency knob (Hz) 4 - Time Knob (seconds) 5 - Generic float knob 6 - Generic Integer knob 7 - Mute button 8 - Toggle button 9 - Trigger button 10 - Percent knob 11 - Position knob 12 - Pan knob 13 - Text edit 14 - Text display 15 - LED 16 - Meter 17 - Momentary button 18 - Distance knob (meters) 19 - Status Display 20 - Hexadecimal knob 21 - Time knob",
    "no": "For more information about each type see below"
   },
   {
    "k": "count_<1-10>",
    "q": "Count",
    "ty": "integer",
    "d": "1",
    "r": "1-256"
   },
   {
    "k": "range_custom_<1-10>",
    "q": "Customize range",
    "ty": "boolean",
    "d": "false",
    "r": "",
    "no": "See Table Below for Types that support Custom ranges"
   },
   {
    "k": "range_minimum_<1-10>",
    "q": "Minimum",
    "ty": "integer",
    "d": "",
    "r": "See Table Below",
    "no": "Only used when Customize range is set to true"
   },
   {
    "k": "range_maximum_<1-10>",
    "q": "Maximum",
    "ty": "integer",
    "d": "",
    "r": "See Table Below",
    "no": "Only used when Customize range is set to true"
   }
  ],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "Date/Time",
  "t": "date_time",
  "c": "control",
  "p": [],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "E-mailer",
  "t": "email",
  "c": "control",
  "p": [],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "Event Log",
  "t": "event_log",
  "c": "control",
  "p": [],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "Event Logger",
  "t": "event_logger",
  "c": "control",
  "p": [
   {
    "k": "Args",
    "q": "Arg Count",
    "ty": "integer",
    "d": "1",
    "r": "0 - 16"
   }
  ],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "Flip-Flop",
  "t": "flip_flop",
  "c": "control",
  "p": [],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "GPS Info",
  "t": "gps_info",
  "c": "control",
  "p": [],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "LFO",
  "t": "control_lfo",
  "c": "control",
  "p": [
   {
    "k": "lfo_type",
    "q": "Type",
    "ty": "integer",
    "d": "0",
    "r": "0 - Generic (Percentage) 1 - Level Modulator 2 - Frequency Modulator"
   }
  ],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "PIN Pad",
  "t": "pinpad_2",
  "c": "control",
  "p": [
   {
    "k": "n_pins",
    "q": "PIN Count",
    "ty": "integer",
    "d": "1",
    "r": "0 - 16"
   }
  ],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "Press and Hold",
  "t": "press_n_hold",
  "c": "control",
  "p": [],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "Selector",
  "t": "selector",
  "c": "control",
  "p": [
   {
    "k": "num_sel",
    "q": "Selection Count",
    "ty": "integer",
    "d": "4",
    "r": "2 - 64"
   }
  ],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "UCI Layer Controller",
  "t": "uci_layer_controller",
  "c": "control",
  "p": [
   {
    "k": "uci",
    "q": "UCI",
    "ty": "string",
    "d": "",
    "r": ""
   },
   {
    "k": "page",
    "q": "Page",
    "ty": "string",
    "d": "",
    "r": ""
   },
   {
    "k": "is_shared",
    "q": "Is Shared",
    "ty": "boolean",
    "d": "false",
    "r": ""
   }
  ],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "UCI Style Controller",
  "t": "uci_style_controller",
  "c": "control",
  "p": [
   {
    "k": "uci",
    "q": "UCI",
    "ty": "string",
    "d": "",
    "r": ""
   }
  ],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "Value Stepper",
  "t": "stepper",
  "c": "control",
  "p": [
   {
    "k": "control_type",
    "q": "Control Type",
    "ty": "integer",
    "d": "2",
    "r": "0 - Gain 1 - percentage 3 - Integer"
   },
   {
    "k": "gain_mode",
    "q": "Mode",
    "ty": "integer",
    "d": "0",
    "r": "0 - Continuous 1 - Discrete",
    "no": "Only used when Control Type is set to Gain"
   },
   {
    "k": "num_steps",
    "q": "Number of Steps",
    "ty": "integer",
    "d": "8",
    "r": "3 - 100",
    "no": "Only used when Control Type is set to Gain and Mode is set to Discrete, or when Control Type is set to Integer"
   },
   {
    "k": "max_gain",
    "q": "Max Gain (dB)",
    "ty": "integer",
    "d": "20",
    "r": "-100 - 20",
    "no": "Only used when Control Type is set to Gain"
   },
   {
    "k": "min_gain",
    "q": "Min Gain (dB)",
    "ty": "integer",
    "d": "-100",
    "r": "-100 - 20",
    "no": "Only used when Control Type is set to Gain"
   }
  ],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "Ping",
  "t": "ping",
  "c": "monitor",
  "p": [],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "SNMP Query",
  "t": "snmp_query",
  "c": "monitor",
  "p": [
   {
    "k": "snmp_num_oid",
    "q": "OID Count",
    "ty": "integer",
    "d": "1",
    "r": "1 - 16"
   },
   {
    "k": "snmp_version",
    "q": "Version",
    "ty": "integer",
    "d": "0",
    "r": "0 - v2c 1 - v3"
   }
  ],
  "pi": "none",
  "po": "none"
 },
 {
  "n": "Scriptable Controls (Storage)",
  "t": "scriptable_controls",
  "c": "storage",
  "p": [
   {
    "k": "config",
    "q": "Config",
    "ty": "string",
    "d": "",
    "r": ""
   }
  ],
  "pi": "none",
  "po": "none"
 }
];
