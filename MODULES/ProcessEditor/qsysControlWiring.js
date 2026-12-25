// qsysControlWiring.js - exportable control wiring (Schematic <-> plugin runtime Lua)
//
// Source of the control names: Q-SYS Designer 10.4 "Tools > View Component Controls Info"
// (every control of every embeddable component, Lua name + caption + type).
// A .qplug can only wire AUDIO / SERIAL pins (GetWiring) - controls of embedded components
// are driven from the plugin runtime Lua (Comp["input_1_gain"].Value = Controls.Knob.Value).
// QPlug exports control links from the Schematic as runtime Lua and only offers these
// concrete controls as pins (everything else - Trigger/Status/None controls, dynamic
// Custom Controls, components without a Controls-Info list - has no exportable pin).
//
// Item: [ pin label, lua control name, kind ('value'|'bool'|'string'), option tag? ]
//   placeholders {i}, {o}, {s+1} ... are expanded with the component's properties
//   (dimension counts are capped: 16 per channel index, 32 taps/filters)
(function () {
  function num(p, k, d) { var v = parseInt(p[k], 10); return isNaN(v) ? d : v; }
  function bool(p, k, d) {
    var v = p[k];
    if (v === undefined || v === null || v === '') return d;
    return v === true || /^(true|1|yes|on)$/i.test(String(v));
  }
  function seq(a, b) { var out = []; for (var i = a; i <= b; i++) out.push(i); return out; }
  // expand one item list: placeholders are replaced per dimension value; a placeholder may add
  // an offset ({s+1}); items with an option tag only appear when the option is on
  function expand(items, dimsFn, optsFn) {
    return function (props) {
      var p = props || {};
      var dims = dimsFn ? dimsFn(p) : {};
      var opts = optsFn ? optsFn(p) : {};
      var out = [];
      items.forEach(function (it) {
        if (it[3] && !opts[it[3]]) return;
        var tpl = it[0] + '\u0000' + it[1];
        var keys = [], re = /\{(\w+)(?:\+(\d+))?\}/g, m;
        while ((m = re.exec(tpl))) {
          if (keys.indexOf(m[1]) < 0) keys.push(m[1]);
        }
        if (!keys.length) { out.push({ pin: it[0], lua: it[1], kind: it[2] }); return; }
        var ranges = keys.map(function (k) { return dims[k] || []; });
        var rec = function (level, vals) {
          if (level === keys.length) {
            var fill = function (s) {
              return s.replace(/\{(\w+)(?:\+(\d+))?\}/g, function (mm, k, off) {
                var i = keys.indexOf(k);
                return String(vals[i] + (off ? parseInt(off, 10) : 0));
              });
            };
            var parts = tpl.split('\u0000');
            out.push({ pin: fill(parts[0]), lua: fill(parts[1]), kind: it[2] });
            return;
          }
          ranges[level].forEach(function (v) { rec(level + 1, vals.concat([v])); });
        };
        rec(0, []);
      });
      return out;
    };
  }

  var W = {};

  // Active Matrix Surround Decoder
  W["active_matrix_surround_decoder"] = expand([
    ["Autobalance Enable", "autobalance_enable", "bool"],
    ["Autobalance Level", "autobalance_level", "value"],
    ["Bypass All Processing", "bypass", "bool"],
    ["Status LED", "status_led", "bool"],
    ["Surround B-Type NR Enable", "surround_btype_enable", "bool"],
    ["Surround Delay", "surround_delay", "value"],
    ["Surround Delay Enable", "surround_delay_enable", "bool"],
    ["Surround LPF Enable", "surround_lpf_enable", "bool"],
  ]);

  // All-Pass Filter Second Order
  W["filter_allpass"] = expand([
    ["Bypass", "bypass", "bool"],
    ["Frequency", "frequency", "value"],
    ["Invert", "invert", "bool"],
    ["Mute", "mute", "bool"],
    ["Q-Factor", "q", "value"],
  ]);

  // Audio Player
  W["audio_file_player"] = expand([
    ["All Files", "all_files", "string"],
    ["Directory (directory)", "directory", "string"],
    ["Directory (directory_ui)", "directory_ui", "string"],
    ["Fast Forward", "fast_forward", "bool"],
    ["File Name (filename)", "filename", "string"],
    ["File Name (filename_ui)", "filename_ui", "string"],
    ["Gain", "gain", "value"],
    ["Location", "locate", "value"],
    ["Loop", "loop", "bool"],
    ["Mute", "mute", "bool"],
    ["Paused LED", "paused", "bool"],
    ["Auto Play on Startup", "play_on_startup", "bool"],
    ["Playing LED", "playing", "bool"],
    ["Time", "progress", "value"],
    ["Remaining", "remaining", "value"],
    ["Rewind", "rewind", "bool"],
    ["Root (root)", "root", "string"],
    ["Root (root_ui)", "root_ui", "string"],
    ["Status", "status", "string"],
    ["Stopped LED", "stopped", "bool"],
  ]);

  // Audio Recorder
  W["audio_file_recorder2"] = expand([
    ["Continuous", "continuous", "bool"],
    ["Bitrate/resolution", "data_rate", "string"],
    ["Directory (directory)", "directory", "string"],
    ["Directory (directory_ui)", "directory_ui", "string"],
    ["Format", "format", "string"],
    ["Length", "length", "value"],
    ["Length limit", "length_limit", "string"],
    ["Name", "name_display", "string"],
    ["Include Date", "name_include_date", "bool"],
    ["Include Sequence", "name_include_sequence", "bool"],
    ["Include Time", "name_include_time", "bool"],
    ["Prefix", "name_prefix", "string"],
    ["Quantize rollover time", "quantize", "bool"],
    ["Maximum age", "remove_files_age", "string"],
    ["Cleanup files", "remove_files_rule", "string"],
    ["Total size limit", "remove_files_size", "string"],
    ["Root (root)", "root", "string"],
    ["Root (root_ui)", "root_ui", "string"],
    ["Sample rate", "sample_rate", "string"],
    ["Space available", "space_available", "string"],
    ["Time available", "time_available", "value"],
  ]);

  // Auto-Pan Effect
  W["effect_autopan"] = expand([
    ["Master Bypass", "bypass", "bool"],
    ["Depth", "depth", "value"],
    ["High-Pass Frequency", "high_frequency", "value"],
    ["LFO Frequency", "lfo_frequency", "value"],
    ["LFO Stereo Spread", "lfo_spread", "value"],
    ["LFO Shape", "lfo_waveform", "value"],
    ["Low-Pass Frequency", "low_frequency", "value"],
    ["Dry/Wet Mix", "mix", "value"],
    ["Wet Gain", "wet_gain", "value"],
    ["Wet Solo", "wet_solo", "bool"],
  ]);

  // Automatic Gain Control
  W["leveler"] = expand([
    ["Applied Gain", "applied_gain", "value"],
    ["Bypass", "bypass", "bool"],
    ["Detector Level", "detector_level", "value"],
    ["Hold Time", "hold_time", "value"],
    ["Input Gain", "input_gain", "value"],
    ["Maximum Gain", "max_gain", "value"],
    ["Output Gain", "output_gain", "value"],
    ["Ratio", "ratio", "value"],
    ["Recovery", "recovery", "bool"],
    ["Recovery Time", "recovery_time", "value"],
    ["Response Time", "response_time", "value"],
    ["Target Level", "target_level", "value"],
    ["Threshold Level", "threshold_level", "value"],
  ]);

  // Band-Pass Filter
  W["filter_bandpass"] = expand([
    ["Bandwidth", "bandwidth", "value"],
    ["Bypass", "bypass", "bool"],
    ["Frequency", "frequency", "value"],
    ["Gain", "gain", "value"],
    ["Invert", "invert", "bool"],
    ["Mute", "mute", "bool"],
  ]);

  // Band-Stop Filter
  W["filter_bandstop"] = expand([
    ["Bandwidth", "bandwidth", "value"],
    ["Bypass", "bypass", "bool"],
    ["Frequency", "frequency", "value"],
    ["Gain", "gain", "value"],
    ["Invert", "invert", "bool"],
    ["Mute", "mute", "bool"],
  ]);

  // Bin Loop
  W["binloop"] = expand([
    ["Current File", "current_file", "string"],
    ["Current Play Count", "current_play_count", "value"],
    ["Current Time", "current_time", "value"],
    ["File Name", "file_name", "string"],
    ["Is Playing", "is_playing", "bool"],
    ["Play Count", "play_count", "value"],
    ["Queue", "queue", "string"],
  ]);

  // Chorus Effect
  W["effect_chorus"] = expand([
    ["Master Bypass", "bypass", "bool"],
    ["Delay", "delay", "value"],
    ["Depth", "depth", "value"],
    ["High-Pass Frequency", "high_frequency", "value"],
    ["LFO Frequency", "lfo_frequency", "value"],
    ["LFO Shape", "lfo_waveform", "value"],
    ["Low-Pass Frequency", "low_frequency", "value"],
    ["Dry/Wet Mix", "mix", "value"],
    ["Wet Gain", "wet_gain", "value"],
    ["Wet Solo", "wet_solo", "bool"],
  ]);

  // Cinema Pink Noise Generator
  W["pink_cinema"] = expand([
    ["RMS Level (dBFS)", "level", "value"],
    ["Mute", "mute", "bool"],
  ]);

  // Compressor
  W["compressor"] = expand([
    ["Applied Gain", "applied_gain", "value"],
    ["Attack Time", "attack", "value"],
    ["Bypass", "bypass", "bool"],
    ["Depth", "depth", "value"],
    ["Detector Level", "detector_level", "value"],
    ["Input Gain", "input_gain", "value"],
    ["Output Gain", "output_gain", "value"],
    ["Ratio", "ratio", "value"],
    ["Release Time", "release", "value"],
    ["Soft Knee", "soft_knee", "value"],
    ["Threshold Level", "threshold_level", "value"],
  ]);

  // Continuous Ambient Compensator
  W["ambient_compensator_continuous_2"] = expand([
    ["Program Cancellation", "adaptive_filter_reduction", "value"],
    ["Applied Gain", "applied_gain", "value"],
    ["Attack Time", "attack", "value"],
    ["Bypass", "bypass", "bool"],
    ["Detector Time", "detector", "value"],
    ["Ambient Detector Level", "detector_level", "value"],
    ["Microphone Filter Bandwidth", "filter_bandwidth", "value"],
    ["Microphone Filter Bypass", "filter_bypass", "bool"],
    ["Microphone Filter Frequency", "filter_frequency", "value"],
    ["Microphone Filter Gain", "filter_gain", "value"],
    ["Microphone Filter Type", "filter_type", "value"],
    ["Input Gain", "input_gain", "value"],
    ["Maximum Program Gain", "max_gain", "value"],
    ["Minimum Program Gain", "min_gain", "value"],
    ["Output Gain", "output_gain", "value"],
    ["Ratio", "ratio", "value"],
    ["Ambient Microphone to Nearest Speaker Distance", "reference_delay_distance", "value"],
    ["Release Time", "release", "value"],
    ["Ambient Threshold Level", "threshold_level", "value"],
  ]);

  // Crossfader
  W["crossfader"] = expand([
    ["Crossfade Time", "crossfade_time", "value"],
    ["Crossfade To A", "crossfade_to_A", "bool"],
    ["Crossfade To B", "crossfade_to_B", "bool"],
    ["Crossfade Type", "crossfade_type", "value"],
    ["Current Gain A", "gain_A", "value"],
    ["Current Gain B", "gain_B", "value"],
    ["Position", "position", "value"],
  ]);

  // Crossover
  W["crossover"] = expand([
    ["High Band Gain", "high_band_gain", "value"],
    ["High Band Invert", "high_band_invert", "bool"],
    ["High Band Link", "high_band_link", "bool"],
    ["High Band Low Frequency", "high_band_low_frequency", "value"],
    ["High Band Low Normalization", "high_band_low_normalization", "value"],
    ["High Band Low Slope", "high_band_low_slope", "value"],
    ["High Band Low Type", "high_band_low_type", "value"],
    ["High Band Mute", "high_band_mute", "bool"],
    ["Low Band Gain", "low_band_gain", "value"],
    ["Low Band High Frequency", "low_band_high_frequency", "value"],
    ["Low Band High Normalization", "low_band_high_normalization", "value"],
    ["Low Band High Slope", "low_band_high_slope", "value"],
    ["Low Band High Type", "low_band_high_type", "value"],
    ["Low Band Invert", "low_band_invert", "bool"],
    ["Low Band Mute", "low_band_mute", "bool"],
    ["Master Gain", "master_gain", "value"],
    ["Master Invert", "master_invert", "bool"],
    ["Master Mute", "master_mute", "bool"],
    ["Mid Band Gain", "mid_band_gain", "value"],
    ["Mid Band High Frequency", "mid_band_high_frequency", "value"],
    ["Mid Band High Normalization", "mid_band_high_normalization", "value"],
    ["Mid Band High Slope", "mid_band_high_slope", "value"],
    ["Mid Band High Type", "mid_band_high_type", "value"],
    ["Mid Band Invert", "mid_band_invert", "bool"],
    ["Mid Band Link", "mid_band_link", "bool"],
    ["Mid Band Low Frequency", "mid_band_low_frequency", "value"],
    ["Mid Band Low Normalization", "mid_band_low_normalization", "value"],
    ["Mid Band Low Slope", "mid_band_low_slope", "value"],
    ["Mid Band Low Type", "mid_band_low_type", "value"],
    ["Mid Band Mute", "mid_band_mute", "bool"],
  ]);

  // Standard Delay
  W["delay"] = expand([
    ["Master Bypass", "bypass", "bool"],
    ["Tap {t} Bypass", "bypass_{t}", "bool"],
    ["Tap {t} Delay", "delay_{t}", "value"],
    ["Master Gain", "gain", "value"],
    ["Tap {t} Gain", "gain_{t}", "value"],
    ["Master Invert", "invert", "bool"],
    ["Tap {t} Invert", "invert_{t}", "bool"],
    ["Master Mute", "mute", "bool"],
    ["Tap {t} Mute", "mute_{t}", "bool"],
  ], function (p) { return { t: seq(1, Math.min(num(p, 'n_taps', 1), 32)) }; });

  // Delay Effect
  W["effect_delay"] = expand([
    ["Master Bypass", "bypass", "bool"],
    ["Delay", "delay", "value"],
    ["High-Pass Frequency", "high_frequency", "value"],
    ["Low-Pass Frequency", "low_frequency", "value"],
    ["Dry/Wet Mix", "mix", "value"],
    ["Note", "note", "value"],
    ["Regeneration", "regeneration", "value"],
    ["Tempo", "tempo", "value"],
  ]);

  // Delay Matrix Mixer
  W["delay_matrix"] = expand([
    ["Input {i} Output {o} Delay", "input_{i}_delay_{o}", "value"],
    ["Input {i} Output {o} Gain", "input_{i}_gain_{o}", "value"],
    ["Input {i} Output {o} Mute", "input_{i}_mute_{o}", "bool"],
  ], function (p) { return { i: seq(1, Math.min(num(p, 'n_inputs', 8), 16)), o: seq(1, Math.min(num(p, 'n_outputs', 8), 16)) }; });

  // Dual-Shelf Equalizer
  W["equalizer_shelving_dual"] = expand([
    ["Bypass", "bypass", "bool"],
    ["Frequency", "frequency", "value"],
    ["High Gain", "high_gain", "value"],
    ["Invert", "invert", "bool"],
    ["Low Gain", "low_gain", "value"],
    ["Master Gain", "master_gain", "value"],
    ["Mute", "mute", "bool"],
    ["Q-Factor", "q", "value"],
  ]);

  // Expander
  W["expander"] = expand([
    ["Applied Gain", "applied_gain", "value"],
    ["Attack Time", "attack", "value"],
    ["Bypass", "bypass", "bool"],
    ["Depth", "depth", "value"],
    ["Detector Level", "detector_level", "value"],
    ["Input Gain", "input_gain", "value"],
    ["Output Gain", "output_gain", "value"],
    ["Ratio", "ratio", "value"],
    ["Release Time", "release", "value"],
    ["Soft Knee", "soft_knee", "value"],
    ["Threshold Level", "threshold_level", "value"],
  ]);

  // FIR Custom Filter
  W["filter_fir"] = expand([
    ["Master Bypass", "bypass", "bool"],
  ]);

  // FIR High-Pass Filter
  W["filter_highpass_fir"] = expand([
    ["Bypass", "bypass", "bool"],
    ["Group Delay", "delay_ui", "value"],
    ["Frequency", "frequency", "value"],
    ["Gain", "gain", "value"],
    ["Invert", "invert", "bool"],
    ["Mute", "mute", "bool"],
  ]);

  // FIR Low-Pass Filter
  W["filter_lowpass_fir"] = expand([
    ["Bypass", "bypass", "bool"],
    ["Group Delay", "delay_ui", "value"],
    ["Frequency", "frequency", "value"],
    ["Gain", "gain", "value"],
    ["Invert", "invert", "bool"],
    ["Mute", "mute", "bool"],
  ]);

  // Flanger Effect
  W["effect_flange"] = expand([
    ["Master Bypass", "bypass", "bool"],
    ["Delay", "delay", "value"],
    ["Depth", "depth", "value"],
    ["Feedback", "feedback", "value"],
    ["High-Pass Frequency", "high_frequency", "value"],
    ["LFO Frequency", "lfo_frequency", "value"],
    ["LFO Shape", "lfo_waveform", "value"],
    ["Low-Pass Frequency", "low_frequency", "value"],
    ["Dry/Wet Mix", "mix", "value"],
    ["Wet Gain", "wet_gain", "value"],
    ["Wet Solo", "wet_solo", "bool"],
  ]);

  // Flattop Graphic Equalizer
  W["equalizer_graphic_flattop"] = expand([
    ["1kHz Bypass", "1kHz_bypass", "bool"],
    ["1kHz Gain", "1kHz_gain", "value"],
    ["2kHz Bypass", "2kHz_bypass", "bool"],
    ["2kHz Gain", "2kHz_gain", "value"],
    ["4kHz Bypass", "4kHz_bypass", "bool"],
    ["4kHz Gain", "4kHz_gain", "value"],
    ["8kHz Bypass", "8kHz_bypass", "bool"],
    ["8kHz Gain", "8kHz_gain", "value"],
    ["16Hz Bypass", "16Hz_bypass", "bool"],
    ["16Hz Gain", "16Hz_gain", "value"],
    ["16kHz Bypass", "16kHz_bypass", "bool"],
    ["16kHz Gain", "16kHz_gain", "value"],
    ["31_5Hz Bypass", "31_5Hz_bypass", "bool"],
    ["31_5Hz Gain", "31_5Hz_gain", "value"],
    ["63Hz Bypass", "63Hz_bypass", "bool"],
    ["63Hz Gain", "63Hz_gain", "value"],
    ["125Hz Bypass", "125Hz_bypass", "bool"],
    ["125Hz Gain", "125Hz_gain", "value"],
    ["250Hz Bypass", "250Hz_bypass", "bool"],
    ["250Hz Gain", "250Hz_gain", "value"],
    ["500Hz Bypass", "500Hz_bypass", "bool"],
    ["500Hz Gain", "500Hz_gain", "value"],
    ["Master Bypass", "bypass", "bool"],
    ["Master Gain", "gain", "value"],
    ["Master Invert", "invert", "bool"],
    ["Master Mute", "mute", "bool"],
  ]);

  // Flattop Parametric Equalizer
  W["equalizer_parametric_flattop"] = expand([
    ["Band {b} Center Bandwidth", "bandwidth_{b}", "value"],
    ["Master Bypass", "bypass", "bool"],
    ["Band {b} Bypass", "bypass_{b}", "bool"],
    ["Band {b} Center Frequency", "frequency_{b}", "value"],
    ["Master Gain", "gain", "value"],
    ["Band {b} Gain", "gain_{b}", "value"],
    ["Band {b} Upper Bandwidth", "high_bandwidth_{b}", "value"],
    ["Band {b} Upper Frequency", "high_frequency_{b}", "value"],
    ["Band {b} Upper Gain", "high_gain_{b}", "value"],
    ["Master Invert", "invert", "bool"],
    ["Band {b} Lower Bandwidth", "low_bandwidth_{b}", "value"],
    ["Band {b} Lower Frequency", "low_frequency_{b}", "value"],
    ["Band {b} Lower Gain", "low_gain_{b}", "value"],
    ["Master Mute", "mute", "bool"],
    ["Band {b} Equalizer Type", "type_{b}", "value"],
  ], function (p) { return { b: seq(1, Math.min(num(p, 'n_bands', 4), 16)) }; });

  // Gain
  W["gain"] = expand([
    ["Bypass", "bypass", "bool"],
    ["Gain", "gain", "value"],
    ["Invert", "invert", "bool"],
    ["Mute", "mute", "bool"],
  ]);

  // Gain Ramp
  W["ramp"] = expand([
    ["Current Gain", "gain", "value"],
    ["Target Gain A", "gain_a", "value"],
    ["Target Gain B", "gain_b", "value"],
    ["Mute", "mute", "bool"],
    ["Ramp Rate A", "rate_a", "value"],
    ["Ramp Rate B", "rate_b", "value"],
    ["Release Time", "release", "value"],
    ["Ramp Time A", "time_a", "value"],
    ["Ramp Time B", "time_b", "value"],
    ["Ramp to A", "to_a", "bool"],
    ["Ramp to B", "to_b", "bool"],
  ]);

  // Gain-Sharing Automatic Mic Mixer
  W["auto_mixer"] = expand([
    ["Channel {ch} Gain", "channel_{ch}_gain", "value"],
    ["Channel {ch} Meter", "channel_{ch}_meter", "value"],
    ["Channel {ch} Open", "channel_{ch}_open", "bool"],
    ["Attack Time", "config_attack_time", "value"],
    ["Depth", "config_depth", "value"],
    ["Hold Time", "config_hold_time", "value"],
    ["Open Indicator Threshold", "config_open_threshold_level", "value"],
    ["Release Time", "config_release_time", "value"],
    ["Rest Gain", "config_rest_gain", "value"],
    ["Threshold", "config_threshold_level", "value"],
    ["Mix Gain", "output_1_gain", "value"],
    ["Mix Mute", "output_1_mute", "bool"],
  ], function (p) { return { ch: seq(1, Math.min(num(p, 'n_channels', 8), 16)) }; });

  // Gate
  W["gate"] = expand([
    ["Applied Gain", "applied_gain", "value"],
    ["Attack Time", "attack", "value"],
    ["Bypass", "bypass", "bool"],
    ["Depth", "depth", "value"],
    ["Detector Level", "detector_level", "value"],
    ["Hold Time", "hold_time", "value"],
    ["Input Gain", "input_gain", "value"],
    ["Open", "open", "bool"],
    ["Output Gain", "output_gain", "value"],
    ["Release Time", "release", "value"],
    ["Threshold Level", "threshold_level", "value"],
  ]);

  // Gated Ambient Compensator
  W["ambient_compensator_gated_2"] = expand([
    ["Applied Gain", "applied_gain", "value"],
    ["Attack Time", "attack", "value"],
    ["Bypass", "bypass", "bool"],
    ["Ambient Detector Level", "detector_level", "value"],
    ["Input Gain", "input_gain", "value"],
    ["Maximum Program Gain", "max_gain", "value"],
    ["Minimum Program Gain", "min_gain", "value"],
    ["Output Gain", "output_gain", "value"],
    ["Program Threshold Level", "program_threshold_level", "value"],
    ["Ratio", "ratio", "value"],
    ["Release Time", "release", "value"],
    ["Ambient Sense Delay Time", "sense_delay_time", "value"],
    ["Sensing", "sensing", "bool"],
    ["Microphone Filter Bandwidth", "side_chain_bandwidth", "value"],
    ["Microphone Filter Bypass", "side_chain_bypass", "bool"],
    ["Microphone Filter Frequency", "side_chain_frequency", "value"],
    ["Microphone Filter Gain", "side_chain_gain", "value"],
    ["Microphone Filter Type", "side_chain_type", "value"],
    ["Ambient Threshold Level", "threshold_level", "value"],
  ]);

  // Gating Automatic Mic Mixer
  W["auto_mixer_gating_adaptive"] = expand([
    ["Channel {ch} Default", "channel_{ch}_default_mic", "bool"],
    ["Channel {ch} Manual", "channel_{ch}_manual", "bool"],
    ["Channel {ch} Name", "channel_{ch}_name", "string"],
    ["Channel {ch} Open", "channel_{ch}_open", "bool"],
    ["Channel {ch} Post-Gate Gain", "channel_{ch}_post_gate_gain", "value"],
    ["Channel {ch} Post-Gate-Mute", "channel_{ch}_post_gate_mute", "bool"],
    ["Channel {ch} Signal Level Above Noise", "channel_{ch}_snr", "value"],
    ["Gate Depth", "config_depth", "value"],
    ["Direct Outputs NOM Attenuation", "config_direct_out_NOM_gain_enable", "bool"],
    ["Hold Time", "config_hold_time", "value"],
    ["Last Mic On", "config_LMO_enable", "bool"],
    ["Threshold Level Above Noise", "config_minimum_snr", "value"],
    ["Number of Open Mics", "config_NOM", "value"],
    ["NOM Gain", "config_NOM_gain", "value"],
    ["Maximum NOM", "config_NOM_maximum", "value"],
    ["NOM Attenuation Response Time", "config_NOM_response_time", "value"],
    ["Mix Gain", "output_1_gain", "value"],
    ["Mix Mute", "output_1_mute", "bool"],
  ], function (p) { return { ch: seq(1, Math.min(num(p, 'n_channels', 8), 16)) }; });

  // Gating Automatic Mic Mixer (Legacy)
  W["auto_mixer_gated"] = expand([
    ["Channel {ch} Manual", "channel_{ch}_manual", "bool"],
    ["Channel {ch} Mode", "channel_{ch}_mode", "value"],
    ["Channel {ch} Open", "channel_{ch}_open", "bool"],
    ["Channel {ch} Priority Level", "channel_{ch}_priority_level", "value"],
    ["Channel {ch} Threshold", "channel_{ch}_threshold", "value"],
    ["ID Gating", "config_adaptive_gating", "bool"],
    ["Background Percentage", "config_background_percentage", "value"],
    ["Gate Depth", "config_depth", "value"],
    ["Hold Time", "config_hold_time", "value"],
    ["Last Mic On", "config_LMO_enable", "bool"],
    ["NOM", "config_NOM", "value"],
    ["NOM Gain", "config_NOM_gain", "value"],
    ["Maximum NOM", "config_NOM_maximum", "value"],
    ["NOM Attenuation Response Time", "config_NOM_response_time", "value"],
    ["Mix Gain", "output_1_gain", "value"],
    ["Mix Mute", "output_1_mute", "bool"],
  ], function (p) { return { ch: seq(1, Math.min(num(p, 'n_channels', 8), 16)) }; });

  // Graphic Equalizer
  W["equalizer_graphic"] = expand([
    ["1kHz Bypass", "1kHz_bypass", "bool"],
    ["1kHz Gain", "1kHz_gain", "value"],
    ["2kHz Bypass", "2kHz_bypass", "bool"],
    ["2kHz Gain", "2kHz_gain", "value"],
    ["4kHz Bypass", "4kHz_bypass", "bool"],
    ["4kHz Gain", "4kHz_gain", "value"],
    ["8kHz Bypass", "8kHz_bypass", "bool"],
    ["8kHz Gain", "8kHz_gain", "value"],
    ["16Hz Bypass", "16Hz_bypass", "bool"],
    ["16Hz Gain", "16Hz_gain", "value"],
    ["16kHz Bypass", "16kHz_bypass", "bool"],
    ["16kHz Gain", "16kHz_gain", "value"],
    ["31_5Hz Bypass", "31_5Hz_bypass", "bool"],
    ["31_5Hz Gain", "31_5Hz_gain", "value"],
    ["63Hz Bypass", "63Hz_bypass", "bool"],
    ["63Hz Gain", "63Hz_gain", "value"],
    ["125Hz Bypass", "125Hz_bypass", "bool"],
    ["125Hz Gain", "125Hz_gain", "value"],
    ["250Hz Bypass", "250Hz_bypass", "bool"],
    ["250Hz Gain", "250Hz_gain", "value"],
    ["500Hz Bypass", "500Hz_bypass", "bool"],
    ["500Hz Gain", "500Hz_gain", "value"],
    ["Master Bypass", "bypass", "bool"],
    ["Master Invert", "invert", "bool"],
    ["Master Gain", "master_gain", "value"],
    ["Master Mute", "mute", "bool"],
  ]);

  // High-Pass Filter
  W["filter_highpass"] = expand([
    ["Bypass", "bypass", "bool"],
    ["Frequency", "frequency", "value"],
    ["Gain", "gain", "value"],
    ["Invert", "invert", "bool"],
    ["Mute", "mute", "bool"],
    ["High-Pass Normalization", "normalization", "value"],
    ["Normalization Label", "normalization_label", "string"],
    ["Q-Factor", "q", "value"],
    ["Q Label", "q_label", "string"],
    ["Slope", "slope", "value"],
    ["Slope Label", "slope_label", "string"],
    ["Filter Type", "type", "value"],
  ]);

  // High-Shelf Equalizer
  W["equalizer_shelving_high"] = expand([
    ["Bypass", "bypass", "bool"],
    ["Frequency", "frequency", "value"],
    ["Gain", "gain", "value"],
    ["Invert", "invert", "bool"],
    ["Master Gain", "master_gain", "value"],
    ["Mute", "mute", "bool"],
    ["Q-Factor", "q", "value"],
  ]);

  // IO Monitor
  W["io_monitor"] = expand([
    ["Channel", "channel", "string"],
    ["Device", "device", "string"],
    ["Location", "location", "string"],
  ]);

  // True Peak/RMS Meter (dBFS)
  W["meter2"] = expand([
    ["Hold Time", "hold_time", "value"],
    ["Infinite Hold", "infinite_hold", "bool"],
    ["Meter (dBFS) {m}", "meter_{m}", "value"],
    ["Peak Level {m}", "peak_{m}", "value"],
    ["Peak Max {m}", "peak_max_{m}", "value"],
    ["Response Time", "response_time", "value"],
    ["RMS Level {m}", "rms_{m}", "value"],
    ["RMS Max {m}", "rms_max_{m}", "value"],
    ["Peak/RMS Select", "select", "value"],
  ], function (p) { var ct = num(p, 'multi_channel_type', 1); return { m: seq(1, ct === 1 ? 1 : (ct === 2 ? 2 : Math.min(num(p, 'multi_channel_count', 8), 16))) }; });

  // Loop Player
  W["loop_player"] = expand([
    ["Output {o} Elapsed", "output_{o}_elapsed", "value"],
    ["Output {o} Gain", "output_{o}_gain", "value"],
    ["Output {o} Next", "output_{o}_next", "string"],
    ["Output {o} Remaining", "output_{o}_remaining", "value"],
    ["Output {o} Status", "output_{o}_status", "string"],
    ["UTC", "utc", "value"],
  ], function (p) { return { o: seq(1, Math.min(num(p, 'n_channels', 8), 16)) }; });

  // Low-Pass Filter
  W["filter_lowpass"] = expand([
    ["Bypass", "bypass", "bool"],
    ["Frequency", "frequency", "value"],
    ["Gain", "gain", "value"],
    ["Invert", "invert", "bool"],
    ["Mute", "mute", "bool"],
    ["Low-Pass Normalization", "normalization", "value"],
    ["Normalization Label", "normalization_label", "string"],
    ["Q-Factor", "q", "value"],
    ["Q Label", "q_label", "string"],
    ["Slope", "slope", "value"],
    ["Slope Label", "slope_label", "string"],
    ["Filter Type", "type", "value"],
  ]);

  // Low-Shelf Equalizer
  W["equalizer_shelving_low"] = expand([
    ["Bypass", "bypass", "bool"],
    ["Frequency", "frequency", "value"],
    ["Gain", "gain", "value"],
    ["Invert", "invert", "bool"],
    ["Master Gain", "master_gain", "value"],
    ["Mute", "mute", "bool"],
    ["Q-Factor", "q", "value"],
  ]);

  // Mixer
  W["mixer"] = expand([
    ["Input {i} Gain", "input_{i}_gain", "value"],
    ["Input {i} Invert", "input_{i}_invert", "bool"],
    ["Input {i} Label", "input_{i}_label", "string", "labels"],
    ["Input {i} Mute", "input_{i}_mute", "bool"],
    ["Input {i} Output {o} Gain", "input_{i}_output_{o}_gain", "value"],
    ["Input {i} Pan", "input_{i}_pan", "value", "pan"],
    ["Input {i} Solo", "input_{i}_solo", "bool"],
    ["Input {i} Trim", "input_{i}_trim", "value"],
    ["Output {o} Gain", "output_{o}_gain", "value"],
    ["Output {o} Invert", "output_{o}_invert", "bool"],
    ["Output {o} Label", "output_{o}_label", "string", "labels"],
    ["Output {o} Mute", "output_{o}_mute", "bool"],
    ["Output {o} Pre/Post", "output_{o}_pre_post", "bool"],
  ], function (p) { return { i: seq(1, Math.min(num(p, 'n_inputs', 8), 16)), o: seq(1, Math.min(num(p, 'n_outputs', 8), 16)) }; }, function (p) { return { labels: bool(p, 'label_controls', true), pan: num(p, 'pan_strategy', 1) === 1 && (num(p, 'n_stereo_inputs', 0) + num(p, 'n_stereo_outputs', 0) > 0) }; });

  // Notch Feedback Controller
  W["feedback_canceler_notch"] = expand([
    ["Active Dynamic-Filter Count", "active_dynamic_filter_count", "value"],
    ["Active Fixed-Filter Count", "active_fixed_filter_count", "value"],
    ["Bandwidth", "bandwidth", "string"],
    ["Bypass", "bypass", "bool"],
    ["Max Dynamic Frequency", "dynamic_max_freq", "value"],
    ["Min Dynamic Frequency", "dynamic_min_freq", "value"],
    ["fixed_filter_count_value", "fixed_filter_count_value", "value"],
    ["Gain", "gain", "value"],
    ["Dynamic-Filter Info", "info_dynamic", "string"],
    ["Fixed-Filter Info", "info_fixed", "string"],
    ["Mute", "mute", "bool"],
    ["Notch {n} Active", "notch_active_{n}", "bool"],
    ["Dynamic-Filter Reclaim Time", "notch_atten_decrease_secs", "value"],
    ["Notch {n} Bandwidth", "notch_bandwidth_{n}", "value"],
    ["Notch {n} Frequency", "notch_frequency_{n}", "value"],
    ["Notch {n} Gain", "notch_gain_{n}", "value"],
    ["Notch {n} Lock", "notch_lock_{n}", "bool"],
    ["Threshold", "notch_maxima_thresh_db", "value"],
    ["Notch {n} Probation", "notch_probation_{n}", "bool"],
    ["Standby Dynamic-Filter Count", "standby_dynamic_filter_count", "value"],
  ], function (p) { return { n: seq(1, Math.min(num(p, 'max_filter_count', 32), 32)) }; });

  // Notch Filter
  W["filter_notch"] = expand([
    ["Bandwidth", "bandwidth", "value"],
    ["Bypass", "bypass", "bool"],
    ["Frequency", "frequency", "value"],
    ["Gain", "gain", "value"],
    ["Invert", "invert", "bool"],
    ["Mute", "mute", "bool"],
  ]);

  // Parametric Equalizer
  W["equalizer_parametric"] = expand([
    ["Band {b} Bandwidth", "bandwidth_{b}", "value"],
    ["Master Bypass", "bypass", "bool"],
    ["Band {b} Bypass", "bypass_{b}", "bool"],
    ["Band {b} Frequency", "frequency_{b}", "value"],
    ["Band {b} Gain", "gain_{b}", "value"],
    ["Master Invert", "invert", "bool"],
    ["Master Gain", "master_gain", "value"],
    ["Master Mute", "mute", "bool"],
    ["Band {b} Equalizer Type", "type_{b}", "value"],
  ], function (p) { return { b: seq(1, Math.min(num(p, 'n_bands', 4), 16)) }; });

  // Peak Limiter
  W["limiter_peak"] = expand([
    ["Applied Gain", "applied_gain", "value"],
    ["Attack Time", "attack", "value"],
    ["Bypass", "bypass", "bool"],
    ["Detector Level", "detector_level", "value"],
    ["Input Gain", "input_gain", "value"],
    ["Output Gain", "output_gain", "value"],
    ["Release Time", "release", "value"],
    ["Threshold Level", "threshold_level", "value"],
  ]);

  // Pink Noise Generator
  W["pink"] = expand([
    ["RMS Level (dBFS)", "level", "value"],
    ["Mute", "mute", "bool"],
  ]);

  // Pitch Shifter Effect
  W["effect_pitch"] = expand([
    ["Master Bypass", "bypass", "bool"],
    ["Crossfade Time", "crossfade_time", "value"],
    ["Left Delay", "delay", "value"],
    ["Detection Frequency", "frequency", "value"],
    ["High-Pass Frequency", "high_frequency", "value"],
    ["Low-Pass Frequency", "low_frequency", "value"],
    ["Dry/Wet Mix", "mix", "value"],
    ["Detected Pitch", "pitch", "value"],
    ["Right Delay", "right_delay", "value"],
    ["Right Pitch Shift", "right_shift", "value"],
    ["Left Pitch Shift", "shift", "value"],
    ["Wet Gain", "wet_gain", "value"],
    ["Wet Solo", "wet_solo", "bool"],
  ]);

  // Priority Ducker
  W["priority_ducker"] = expand([
    ["Active", "active", "bool"],
    ["Applied Gain", "applied_gain", "value"],
    ["Attack Time", "attack", "value"],
    ["Bypass", "bypass", "bool"],
    ["Depth", "depth", "value"],
    ["Detector Level", "detector_level", "value"],
    ["Hold Time", "hold_time", "value"],
    ["Input Gain", "input_gain", "value"],
    ["Output Gain", "output_gain", "value"],
    ["Priority Gain", "priority_gain", "value"],
    ["Release Time", "release", "value"],
    ["Threshold Level", "threshold_level", "value"],
  ]);

  // Responsalyzer
  W["responsalyzer"] = expand([
    ["Coherence", "coherence", "value"],
    ["Frequencies", "frequency", "value"],
    ["Short Impulse Response", "impulse", "value"],
    ["Impulse Response Length", "impulse_length", "value"],
    ["Impulse Response", "impulse_long", "value"],
    ["Magnitude Response", "magnitude", "value"],
    ["Measurement Gain", "measurement_gain", "value"],
    ["Gain Bypass", "measurement_gain_bypass", "bool"],
    ["Phase Response", "phase", "value"],
    ["Reference Delay", "reference_delay", "value"],
    ["Auto Set Delay", "reference_delay_auto_set", "bool"],
    ["Delay Bypass", "reference_delay_bypass", "bool"],
    ["RTA", "response", "value"],
    ["Update", "update", "bool"],
  ]);

  // Lush Reverb Effect
  W["effect_reverb"] = expand([
    ["Master Bypass", "bypass", "bool"],
    ["Comb Crossover", "CombCrossover", "value"],
    ["Comb Decay Time", "CombDecayTime", "value"],
    ["Comb Decay Time High", "CombDecayTimeHi", "value"],
    ["Comb Decay Time High 0", "CombDecayTimeHi_0", "value"],
    ["Comb Decay Time High 1", "CombDecayTimeHi_1", "value"],
    ["Comb Decay Time High 2", "CombDecayTimeHi_2", "value"],
    ["Comb Decay Time High 3", "CombDecayTimeHi_3", "value"],
    ["Comb Decay Time Low", "CombDecayTimeLo", "value"],
    ["Comb Decay Time Low 0", "CombDecayTimeLo_0", "value"],
    ["Comb Decay Time Low 1", "CombDecayTimeLo_1", "value"],
    ["Comb Decay Time Low 2", "CombDecayTimeLo_2", "value"],
    ["Comb Decay Time Low 3", "CombDecayTimeLo_3", "value"],
    ["Comb Delay Offset", "CombDelayOffset", "value"],
    ["Comb Diff Coef", "CombDiffCoef", "value"],
    ["Comb Diff Ratio", "CombDiffRatio", "value"],
    ["Comb FB Delay 1", "CombFBDelay1", "value"],
    ["Comb FB Ratio 2", "CombFBRatio2", "value"],
    ["Comb FB Ratio 3", "CombFBRatio3", "value"],
    ["Comb FB Ratio 4", "CombFBRatio4", "value"],
    ["Comb FB Ratio 5", "CombFBRatio5", "value"],
    ["Comb FB Ratio 6", "CombFBRatio6", "value"],
    ["Comb Gain 1", "CombGain1", "value"],
    ["Comb Gain 2", "CombGain2", "value"],
    ["Comb Gain 3", "CombGain3", "value"],
    ["Comb Gain 4", "CombGain4", "value"],
    ["Comb Gain 5", "CombGain5", "value"],
    ["Comb Gain 6", "CombGain6", "value"],
    ["Comb Level", "CombLevel", "value"],
    ["Comb Mix Dry", "CombMixDry", "value"],
    ["Comb Mute", "CombMute", "bool"],
    ["Crossover Frequency", "crossover_frequency", "value"],
    ["Diffusion", "diffusion", "value"],
    ["ER Coef Max", "ERCoefMax", "value"],
    ["ER Coef Min", "ERCoefMin", "value"],
    ["ER Diffusion", "ERDiffusion", "value"],
    ["ER Comb Input", "ERInputCombs", "value"],
    ["ER Input Dry", "ERInputDry", "value"],
    ["ER Comb Output", "EROutputCombs", "value"],
    ["ER Pre Delay", "ERPreDelay", "value"],
    ["Pre Delay R Offset", "ERPreDelayOffset", "value"],
    ["ER Ratio 2", "ERRatio2", "value"],
    ["ER Ratio 3", "ERRatio3", "value"],
    ["ER Ratio 4", "ERRatio4", "value"],
    ["Gate Attack", "GateAttack", "value"],
    ["Gate Attenuation", "GateAttenuation", "value"],
    ["Gate Hold", "GateHold", "value"],
    ["Gate Ratio", "GateRatio", "value"],
    ["Gate Release", "GateRelease", "value"],
    ["Gate Threshold", "GateThreshold", "value"],
    ["Low-Cut Frequency", "high_frequency", "value"],
    ["High Reverb Time", "high_reverb_time", "value"],
    ["High Shelf Frequency", "HighShelfFrequency", "value"],
    ["High Shelf Gain", "HighShelfGain", "value"],
    ["High Shelf Q Factor", "HighShelfQFactor", "value"],
    ["LER Delay 1", "LERDelay1", "value"],
    ["High-Cut Frequency", "low_frequency", "value"],
    ["Low Reverb Time", "low_reverb_time", "value"],
    ["Low Shelf Frequency", "LowShelfFrequency", "value"],
    ["Low Shelf Gain", "LowShelfGain", "value"],
    ["Low Shelf Q Factor", "LowShelfQFactor", "value"],
    ["Dry/Wet Mix", "mix", "value"],
    ["Parametric 1 Frequency", "Parametric1Frequency", "value"],
    ["Parametric 1 Gain", "Parametric1Gain", "value"],
    ["Parametric 2 Q Factor (Parametric1QFactor)", "Parametric1QFactor", "value"],
    ["Parametric 2 Frequency", "Parametric2Frequency", "value"],
    ["Parametric 2 Gain", "Parametric2Gain", "value"],
    ["Parametric 2 Q Factor (Parametric2QFactor)", "Parametric2QFactor", "value"],
    ["Pre-Delay", "pre_delay", "value"],
    ["RER Delay 1", "RERDelay1", "value"],
    ["Size", "size", "value"],
    ["Size 0", "size_0", "value"],
    ["Size 1", "size_1", "value"],
    ["Size 2", "size_2", "value"],
    ["Size 3", "size_3", "value"],
    ["Wet Level", "WetLevel", "value"],
  ]);

  // Room Combiner
  W["room_combiner"] = expand([
    ["Room {r} Input Gain", "input_{r}_gain", "value"],
    ["Room {r} Input Mute", "input_{r}_mute", "bool"],
    ["Link Input Gain", "link_input_gain", "bool"],
    ["Link Input Mute", "link_input_mute", "bool"],
    ["Link Output Gain", "link_output_gain", "bool"],
    ["Link Output Mute", "link_output_mute", "bool"],
    ["Room {r} Output Combined", "output_{r}_combined", "bool"],
    ["Room {r} Output Gain", "output_{r}_gain", "value"],
    ["Room {r} Output Mute", "output_{r}_mute", "bool"],
    ["Room Combiner Output Configuration", "room_combiner_output_configuration", "string"],
    ["Wall {w} Rooms", "wall_{w}_config", "string"],
    ["Wall {w} Open", "wall_{w}_open", "bool"],
  ], function (p) { return { r: seq(1, Math.min(num(p, 'n_rooms', 8), 16)), w: seq(1, Math.min(num(p, 'n_walls', 8), 16)) }; });

  // Router
  W["router_with_output"] = expand([
    ["Output {o} Mute", "mute_{o}", "bool"],
    ["Output {o} Input {i} Select", "output_{o}_input_{i}_select", "bool"],
    ["Output {o} Select", "select_{o}", "value"],
  ], function (p) { return { i: seq(1, Math.min(num(p, 'n_inputs', 8), 16)), o: seq(1, Math.min(num(p, 'n_outputs', 8), 16)) }; });

  // RTA - Band-Pass
  W["rta_bandpass"] = expand([
    ["Frequencies", "frequency", "value"],
    ["Max Hold", "infinite_max_hold", "bool"],
    ["Max Hold Time", "max_hold_time", "value"],
    ["Max RMS Levels", "max_rms", "value"],
    ["RMS Levels", "rms", "value"],
    ["RMS Time Constant", "rms_response_time", "value"],
  ]);

  // Signal Presence
  W["signal_presence"] = expand([
    ["Hold Time", "hold_time", "value"],
    ["Infinite Hold", "infinite_hold", "bool"],
    ["Signal Presence", "signal_presence", "bool"],
    ["Peak Threshold", "threshold", "value"],
  ]);

  // Sine Generator
  W["sine"] = expand([
    ["Frequency", "frequency", "value"],
    ["RMS Level (dBFS)", "level", "value"],
    ["Mute", "mute", "bool"],
  ]);

  // SMPTE LTC Generator
  W["linear_timecode_encoder"] = expand([
    ["Drop Frame (30 (Pulldown) only)", "drop_frame", "bool"],
    ["Frame Rate (fps)", "frame_rate", "value"],
    ["Frames In", "frames_in", "value"],
    ["Frames Out", "frames_out", "value"],
    ["Hours In", "hours_in", "value"],
    ["Hours Out", "hours_out", "value"],
    ["Minutes In", "minutes_in", "value"],
    ["Minutes Out", "minutes_out", "value"],
    ["Output Timecode When Paused", "output_when_paused", "bool"],
    ["Paused", "paused", "bool"],
    ["Seconds In", "seconds_in", "value"],
    ["Seconds Out", "seconds_out", "value"],
    ["Started", "started", "bool"],
    ["Stopped", "stopped", "bool"],
  ]);

  // SMPTE LTC Reader
  W["linear_timecode_decoder"] = expand([
    ["Drop Frame (30 (Pulldown) only)", "drop_frame", "bool"],
    ["Frame", "frame", "value"],
    ["Frame Offset", "frame_offset", "value"],
    ["Frame Rate (fps)", "frame_rate", "value"],
    ["Frames", "frames", "value"],
    ["Hours", "hours", "value"],
    ["Minutes", "minutes", "value"],
    ["Seconds", "seconds", "value"],
    ["Time", "time", "value"],
    ["Timecode", "time_string", "string"],
  ]);

  // System Mute
  W["system_mute"] = expand([
    ["Gain", "gain", "value"],
    ["Mute", "mute", "bool"],
  ]);

  // Tremolo Effect
  W["effect_tremolo"] = expand([
    ["Master Bypass", "bypass", "bool"],
    ["Depth", "depth", "value"],
    ["High-Pass Frequency", "high_frequency", "value"],
    ["LFO Frequency", "lfo_frequency", "value"],
    ["LFO Shape", "lfo_waveform", "value"],
    ["Low-Pass Frequency", "low_frequency", "value"],
    ["Dry/Wet Mix", "mix", "value"],
    ["Wet Gain", "wet_gain", "value"],
    ["Wet Solo", "wet_solo", "bool"],
  ]);

  // A-Weighting Filter
  W["filter_weighting"] = expand([
    ["Master Bypass", "bypass", "bool"],
    ["Master Mute", "mute", "bool"],
  ]);

  // White Noise Generator
  W["white"] = expand([
    ["RMS Level (dBFS)", "level", "value"],
    ["Mute", "mute", "bool"],
  ]);

  // Astronomical Clock
  W["sun"] = expand([
    ["Day Length", "day_length", "value"],
    ["Is Day", "is_day", "bool"],
    ["Latitude", "lat", "value"],
    ["Longitude", "long", "value"],
    ["Solar Noon", "solar_noon_time", "string"],
    ["Sunrise Time", "sunrise_time", "string"],
    ["Sunset Time", "sunset_time", "string"],
  ]);

  // Blinking LED
  W["blinker"] = expand([
    ["LED", "blink", "bool"],
    ["Duty Cycle", "duty_cycle", "value"],
    ["Enable", "enable", "bool"],
    ["Random", "random", "bool"],
    ["Period", "time", "value"],
  ]);

  // Color Picker
  W["color_picker"] = expand([
    ["Hue (color_picker_hue)", "color_picker_hue", "value"],
    ["Saturation (color_picker_saturation)", "color_picker_saturation", "value"],
    ["Value (color_picker_value)", "color_picker_value", "value"],
    ["Hue (hsv_hue)", "hsv_hue", "value"],
    ["Saturation (hsv_saturation)", "hsv_saturation", "value"],
    ["Value (hsv_value)", "hsv_value", "value"],
    ["Blue", "rgb_blue", "value"],
    ["Green", "rgb_green", "value"],
    ["Color", "rgb_output", "string"],
    ["Red", "rgb_red", "value"],
  ]);

  // Contact List
  W["contact_list"] = expand([
    ["List", "list", "string"],
    ["Names", "names", "string"],
    ["Number", "number", "string"],
    ["Search", "search", "string"],
  ]);

  // Date/Time
  W["date_time"] = expand([
    ["Format", "format", "string"],
    ["Format String", "format_string", "string"],
    ["output", "output", "string"],
  ]);

  // E-mailer
  W["email"] = expand([
    ["From", "from", "string"],
    ["Message", "message", "string"],
    ["Password", "password", "string"],
    ["Server Requires SSL", "requires_ssl", "bool"],
    ["Server", "server", "string"],
    ["Status", "status", "string"],
    ["Subject", "subject", "string"],
    ["To", "to", "string"],
  ]);

  // Event Log
  W["event_log"] = expand([
    ["Last Entry", "last_entry", "string"],
    ["Lua Table", "last_script", "string"],
  ]);

  // Event Logger
  W["event_logger"] = expand([
    ["Arg {n}", "arg{n}", "string"],
    ["Log Entry", "message", "string"],
    ["Severity", "severity", "string"],
  ], function (p) { return { n: seq(1, Math.min(num(p, 'Args', 1), 16)) }; });

  // Flip-Flop
  W["flip_flop"] = expand([
    ["Not out", "not", "bool"],
    ["Out", "out", "bool"],
    ["State", "state", "bool"],
  ]);

  // GPS Info
  W["gps_info"] = expand([
    ["Course", "course", "value"],
    ["Day", "day", "value"],
    ["Latitude", "latitude", "value"],
    ["Longitude", "longitude", "value"],
    ["Month", "month", "value"],
    ["Satellite Count", "satellite_count", "value"],
    ["Speed", "speed", "value"],
    ["UTC", "utc", "value"],
    ["Year", "year", "value"],
  ]);

  // LFO
  W["control_lfo"] = expand([
    ["Duty Cycle", "duty_cycle", "value"],
    ["Enable", "enable", "bool"],
    ["Maximum", "percent_maximum", "value"],
    ["Minimum", "percent_minimum", "value"],
    ["Output", "percent_output", "value"],
    ["Period", "period", "value"],
    ["Waveform", "waveform", "value"],
  ]);

  // PIN Pad
  W["pinpad_2"] = expand([
    ["PIN", "pin", "string"],
    ["PIN {p+1}", "pin_{p}", "string"],
    ["PIN Match {p+1}", "pin_match_{p}", "bool"],
  ], function (p) { return { p: seq(0, Math.max(0, Math.min(num(p, 'n_pins', 1), 16) - 1)) }; });

  // Press and Hold
  W["press_n_hold"] = expand([
    ["Hold Time", "hold_time", "value"],
    ["Input", "input", "bool"],
  ]);

  // Selector
  W["selector"] = expand([
    ["Label {s+1}", "label_{s}", "string"],
    ["Selector", "selector", "string"],
    ["Selector {s+1}", "selector_{s}", "bool"],
    ["Output", "value", "string"],
    ["Output {s+1}", "value_{s}", "string"],
  ], function (p) { return { s: seq(0, Math.max(0, Math.min(num(p, 'num_sel', 4), 16) - 1)) }; });

  // Value Stepper
  W["stepper"] = expand([
    ["Decrease", "decrease", "bool"],
    ["Hold Off", "hold_off", "value"],
    ["Increase", "increase", "bool"],
    ["Time", "time", "value"],
    ["Value", "value", "value"],
  ]);

  // Ping
  W["ping"] = expand([
    ["Error Tolerance Count", "error_tolerance_count", "value"],
    ["Host Name", "hostname", "string"],
    ["Packet Count", "packet_count", "value"],
    ["Ping Interval", "ping_interval", "value"],
    ["Start", "start", "bool"],
    ["Status", "status_led", "bool"],
    ["Timeout", "timeout", "value"],
  ]);

  // SNMP Query
  W["snmp_query"] = expand([
    ["Community", "community", "string"],
    ["Comparison Operator {n}", "comparison_{n}", "string"],
    ["Host Name", "hostname", "string"],
    ["Last Value {n}", "last_value_{n}", "string"],
    ["OID {n}", "oid_{n}", "string"],
    ["OID Error {n}", "oid_error_led_{n}", "bool"],
    ["Query Interval", "query_interval", "value"],
    ["Start", "start", "bool"],
    ["Status", "status_led", "bool"],
    ["Trigger Value {n}", "trigger_value_{n}", "string"],
  ], function (p) { return { n: seq(1, Math.min(num(p, 'snmp_num_oid', 1), 16)) }; });

  // Scriptable Controls
  W["scriptable_controls"] = expand([
    ["Code", "code", "string"],
    ["Log History (log_history)", "log_history", "string"],
    ["Log History (log_history_hex)", "log_history_hex", "string"],
    ["Log History (log_history_mixed)", "log_history_mixed", "string"],
    ["Magic Number", "magic_number", "string"],
    ["Script Error Count", "script_error_count", "value"],
    ["Script Info", "script_info", "string"],
    ["Script Load", "script_load", "value"],
    ["Script Memory", "script_memory", "value"],
  ]);

  // ---- stereo variants: controls that only exist / change when the component is switched to Stereo
  var V = {};

  // Auto-Pan Effect
  V["effect_autopan"] = { when: function (p) { return num(p, 'io_config', 0) === 1; }, pins: expand([
    ["Master Bypass", "bypass", "bool"],
    ["Depth", "depth", "value"],
    ["High-Pass Frequency", "high_frequency", "value"],
    ["LFO Frequency", "lfo_frequency", "value"],
    ["LFO Stereo Spread", "lfo_spread", "value"],
    ["LFO Shape", "lfo_waveform", "value"],
    ["Low-Pass Frequency", "low_frequency", "value"],
    ["Dry/Wet Mix", "mix", "value"],
    ["Stereo Spread", "spread", "value"],
    ["Wet Gain", "wet_gain", "value"],
    ["Wet Solo", "wet_solo", "bool"],
  ]) };

  // Pitch Shifter Effect
  V["effect_pitch"] = { when: function (p) { return num(p, 'io_config', 0) >= 1; }, pins: expand([
    ["Master Bypass", "bypass", "bool"],
    ["Crossfade Time", "crossfade_time", "value"],
    ["Left Delay", "delay", "value"],
    ["Detection Frequency", "frequency", "value"],
    ["High-Pass Frequency", "high_frequency", "value"],
    ["Low-Pass Frequency", "low_frequency", "value"],
    ["Dry/Wet Mix", "mix", "value"],
    ["Left Detected Pitch", "pitch", "value"],
    ["Right Delay", "right_delay", "value"],
    ["Right Detected Pitch", "right_pitch", "value"],
    ["Right Pitch Shift", "right_shift", "value"],
    ["Left Pitch Shift", "shift", "value"],
    ["Stereo Spread", "spread", "value"],
    ["Wet Gain", "wet_gain", "value"],
    ["Wet Solo", "wet_solo", "bool"],
  ]) };

  // Signal Presence
  V["signal_presence"] = { when: function (p) { return num(p, 'multi_channel_type', 1) >= 2; }, pins: expand([
    ["Hold Time", "hold_time", "value"],
    ["Infinite Hold", "infinite_hold", "bool"],
    ["Signal Presence {n}", "signal_presence_{n}", "bool"],
    ["Peak Threshold", "threshold", "value"],
  ], function (p) { var ct = num(p, 'multi_channel_type', 1); return { n: seq(1, ct === 3 ? Math.min(num(p, 'multi_channel_count', 8), 16) : 2) }; }) };

  // Tremolo Effect
  V["effect_tremolo"] = { when: function (p) { return num(p, 'io_config', 0) >= 1; }, pins: expand([
    ["Master Bypass", "bypass", "bool"],
    ["Depth", "depth", "value"],
    ["High-Pass Frequency", "high_frequency", "value"],
    ["LFO Frequency", "lfo_frequency", "value"],
    ["LFO Stereo Spread", "lfo_spread", "value"],
    ["LFO Shape", "lfo_waveform", "value"],
    ["Low-Pass Frequency", "low_frequency", "value"],
    ["Dry/Wet Mix", "mix", "value"],
    ["Stereo Spread", "spread", "value"],
    ["Wet Gain", "wet_gain", "value"],
    ["Wet Solo", "wet_solo", "bool"],
  ]) };

  var G = (typeof window !== 'undefined') ? window : (typeof globalThis !== 'undefined' ? globalThis : this);
  G.QSYS_CONTROL_WIRING = W;
  G.QSYS_CONTROL_WIRING_VARIANTS = V;
})();

// exportable control pins of one component instance (empty = none shown in the Schematic)
function controlWiringPins(compType, props) {
  var p = props || {};
  var v = (typeof QSYS_CONTROL_WIRING_VARIANTS !== 'undefined') ? QSYS_CONTROL_WIRING_VARIANTS[compType] : null;
  if (v) { try { if (v.when(p)) return v.pins(p) || []; } catch (e) {} }
  var f = QSYS_CONTROL_WIRING[compType];
  if (typeof f !== 'function') return [];
  try { return f(p) || []; } catch (e) { return []; }
}

// find one exportable control pin of a component instance by its pin label
function controlWiringFind(compType, props, pinName) {
  var pins = controlWiringPins(compType, props);
  for (var i = 0; i < pins.length; i++) {
    if (pins[i].pin === pinName) return pins[i];
  }
  return null;
}

// effective count of a plugin control (property-driven counts resolve the property)
function qplugControlCount(c, properties) {
  if (c && c.CountSource === 'property' && c.CountProperty) {
    var p = (properties || []).find(function (x) { return x.Name === c.CountProperty; });
    if (p) {
      var v = parseInt(p.Value, 10);
      if (!isNaN(v)) return Math.max(1, v);
    }
  }
  return Math.max(1, Math.floor(Number(c && c.Count) || 1) || 1);
}

// control pins of the Controls-IN / Controls-OUT nodes: one pin per control, array
// controls (Count > 1) one pin per element ("Name 1" ... "Name N")
function controlSocketList(controls, properties) {
  var out = [];
  (controls || []).forEach(function (c) {
    var n = qplugControlCount(c, properties);
    if (n > 1) {
      for (var i = 1; i <= n; i++) out.push({ pin: c.Name + ' ' + i, name: c.Name, idx: i, ctrl: c });
    } else {
      out.push({ pin: c.Name, name: c.Name, idx: 0, ctrl: c });
    }
  });
  return out;
}

// value field of a plugin control in Q-SYS runtime Lua (.Boolean / .String / .Value)
function qplugControlField(ctrl) {
  var ct = ctrl && ctrl.ControlType;
  if (ct === 'Fader') ct = 'Knob';
  if (ct === 'Label') ct = 'Text';
  if (ct === 'Button' || ct === 'Indicator') return 'Boolean';
  if (ct === 'Text') return 'String';
  return 'Value';
}

var QPLUG_LUA_WORDS = { and: 1, break: 1, do: 1, else: 1, elseif: 1, end: 1, false: 1, for: 1, function: 1, goto: 1, if: 1, in: 1, local: 1, nil: 1, not: 1, or: 1, repeat: 1, return: 1, then: 1, true: 1, until: 1, while: 1 };

// runtime Lua accessor of one plugin control pin: Controls.Knob / Controls["My Knob"] / Controls.Gain[2]
function qplugControlLua(pinEntry) {
  var name = String(pinEntry && pinEntry.name || '');
  var base = (/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) && !QPLUG_LUA_WORDS[name])
    ? 'Controls.' + name
    : 'Controls[' + JSON.stringify(name) + ']';
  return pinEntry && pinEntry.idx ? base + '[' + pinEntry.idx + ']' : base;
}

// pin label -> socket entry (for Control Properties / validation / export)
function controlPinIndex(controls, properties) {
  var map = {};
  controlSocketList(controls, properties).forEach(function (s) { map[s.pin] = s; });
  return map;
}
