// Frontend code
// Structure: state → setup/draw → layout → visual style → DOM → record text
// Part of this code was generated with the assistance of ChatGPT (5.0, free version, 23 April 2026)

const BACKEND_URL = "http://127.0.0.1:8000";

let input_box;

let add_frag_btn, next_btn;
let sum_btn, reason_btn, shift_btn, skip_s2_btn;
let compare_a_btn, compare_b_btn, stop_btn;
let frag_btn, recon_btn, enlarged_btn, s5_rewrite_btn;
let rewrite_btn, archive_btn, keep_btn, edge_btn;
let save_btn;
let cand_btns = [];

// Main stage state
let stage = 1;
let echo_text = "Some memory echoes are moving quietly.";
let note_text = "";

let frags = [];
let refl_sum = "";
let refl_reason = "";
let refl_shift = "";
let recon_mode = "";

let detail = "";
let detail_type = "";
let detail_risk = "";
let detail_reason = "";
let detail_shift = "";

let s3_refl = "";
let s5_pause = "";
let s5_question = "";
let cands = [];
let id_type = "";

let mem_log = [];
let saved_exp = "";
let future_note = "";
let clear_piece = "";

// Generation state
let refl_limit = 0;
let gen_count = 0;
let is_gen = false;
let is_outline_req = false;

// Control balance
let view_ctrl = 0.92;
let sys_ctrl = 0.08;
let view_show = 0.92;
let sys_show = 0.08;
let view_target = 0.92;
let sys_target = 0.08;

// Stage 4 loop state
let loop_heat = 0;
let compare_heat = 0;
let stop_count = 0;
let last_auto_ms = 0;
let auto_on = true;
let auto_pulse = 0;

let s4_start_ms = 0;
let s4_min_ms = 34000;
let s4_echo_count = 0;
let s4_prompt_i = 0;

// Stage seeds
let s5_seed = 501;
let s6_seed = 601;
let s7_seed = 701;

let stage_modes = {
  1: ["fragments", "sense_echo", "open_line", "float"],
  2: ["outline", "cause", "small_shift", "open_cause"],
  3: ["foreground", "fade", "stick", "narrow", "self_measure"],
  4: ["compress", "fix_fail", "compare_trap", "cause_loop", "demand", "id_shift", "exit_fail"],
  5: ["pause", "name", "separate", "question"],
  6: ["lower", "return", "keep", "limit", "widen"],
  7: ["archive", "distance", "future", "experience", "exit"]
};

let all_modes = [
  "fragments",
  "sense_echo",
  "open_line",
  "float",
  "outline",
  "cause",
  "small_shift",
  "open_cause",
  "foreground",
  "fade",
  "stick",
  "narrow",
  "self_measure",
  "compress",
  "fix_fail",
  "compare_trap",
  "cause_loop",
  "demand",
  "id_shift",
  "exit_fail",
  "pause",
  "name",
  "separate",
  "question",
  "lower",
  "return",
  "keep",
  "limit",
  "widen",
  "archive",
  "distance",
  "future",
  "experience",
  "exit"
];

let s4_prompts = [
  "This part could still be checked again.",
  "Something has not closed.",
  "Maybe another version will feel more accurate.",
  "The difference is small, but it keeps asking.",
  "The better version still seems just ahead.",
  "This detail returns as if it could explain too much."
];

let echo_ghosts = [];

let rec_state = {
  judge: false,
  archive: false,
  material: false,
  edge: false
};

let mem_params = {
  amplification: 0.1,
  omission: 0.1,
  self_judgement: 0.0,
  repetition: 0.0,
  memory_weight: 1.0,
  attention_scope: 1.0
};

// Stage 7 closing state
let s7_ready_close = false;
let s7_feedback = {
  active: false,
  start_frame: 0,
  duration: 150,
  text: ""
};

let is_closing = false;
let close_p = 0;
let close_start_frame = 0;
let mem_closed = false;
let close_future = "";

let close_content_fade = 1;
let close_overlay_a = 0;
let dom_fade_started = false;

// Layout state
let ui = {
  margin: 28,

  top_x: 28,
  top_y: 22,
  top_w: 1000,
  top_h: 170,

  body_y: 212,

  left_x: 28,
  left_y: 212,
  left_w: 600,
  left_h: 500,

  right_x: 648,
  right_y: 212,
  right_w: 600,
  right_h: 500,

  bar_x: 28,
  bar_y: 0,
  bar_w: 1000,
  bar_h: 8
};

let stage_names = {
  1: "Fragments Surface",
  2: "Light Arrangement",
  3: "The Detail Gains Weight",
  4: "Echo Loop",
  5: "Held Still",
  6: "Weight Redistributed",
  7: "The Trace Recedes"
};

let ctrl_levels = {
  1: { viewer: 0.92, system: 0.08 },
  2: { viewer: 0.82, system: 0.18 },
  3: { viewer: 0.60, system: 0.40 },
  4: { viewer: 0.42, system: 0.58 },
  5: { viewer: 0.50, system: 0.50 },
  6: { viewer: 0.78, system: 0.22 },
  7: { viewer: 0.93, system: 0.07 }
};

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont("Quicksand");

  load_saved_exp();
  create_dom();

  style_dom();
  update_ctrl(true);
  update_mem_params();
  update_layout();
  update_prompt();
  update_buttons();

  last_auto_ms = millis();
}

function create_dom() {
  input_box = createInput("");

  add_frag_btn = createButton("Leave it here");
  add_frag_btn.mousePressed(add_frag);

  next_btn = createButton("Continue");
  next_btn.mousePressed(next_stage);

  sum_btn = createButton("Let an outline form");
  sum_btn.mousePressed(save_refl_sum);

  reason_btn = createButton("Add one possible cause");
  reason_btn.mousePressed(save_refl_reason);

  shift_btn = createButton("Leave one direction of change");
  shift_btn.mousePressed(save_refl_shift);

  skip_s2_btn = createButton("Let the detail surface by itself");
  skip_s2_btn.mousePressed(skip_s2);

  for (let i = 0; i < 3; i++) {
    let btn = createButton("Approaching a detail");
    btn.mousePressed(() => choose_cand(i));
    cand_btns.push(btn);
  }

  compare_a_btn = createButton("Look at it again");
  compare_a_btn.mousePressed(() => choose_compare("A"));

  compare_b_btn = createButton("Approach from another side");
  compare_b_btn.mousePressed(() => choose_compare("B"));

  stop_btn = createButton("Let it stop here");
  stop_btn.mousePressed(try_stop);

  frag_btn = createButton("It is a memory fragment");
  frag_btn.mousePressed(() => name_mem_type("memory fragment"));

  recon_btn = createButton("It is a reconstruction");
  recon_btn.mousePressed(() => name_mem_type("a reconstruction"));

  enlarged_btn = createButton("It is an enlarged detail");
  enlarged_btn.mousePressed(() => name_mem_type("an enlarged detail"));

  s5_rewrite_btn = createButton("Let the judgement become a smaller question");
  s5_rewrite_btn.mousePressed(rewrite_s5_judge);

  rewrite_btn = createButton("Do not let the judgement speak for me");
  rewrite_btn.mousePressed(rewrite_judge);

  archive_btn = createButton("Let this memory reconstruction move away");
  archive_btn.mousePressed(archive_loop_ver);

  keep_btn = createButton("Keep one clear piece");
  keep_btn.mousePressed(keep_clear_piece);

  edge_btn = createButton("Give reflection a soft edge");
  edge_btn.mousePressed(set_refl_edge);

  save_btn = createButton("Save this experience");
  save_btn.mousePressed(handle_s7_btn);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  update_layout();
  place_dom();
  update_buttons();
}

function draw() {
  update_ctrl_anim();
  update_layout();
  style_input();

  if (is_closing) {
    update_close();

    if (close_p < 0.72) {
      draw_bg();
      draw_record_panel();
      draw_panels();
      draw_echo_panel();
      draw_stage_bar();
      draw_page_fade();
    } else {
      draw_close_scene();
      draw_stage_bar();
    }

    return;
  }

  if (mem_closed) {
    draw_closed();
    draw_stage_bar();
    return;
  }

  draw_bg();
  draw_record_panel();
  draw_panels();

  auto_loop();

  draw_echo_panel();
  draw_stage_bar();
  draw_s7_feedback();
}

// Animation helpers
function ease_in_out(t) {
  if (t < 0.5) return 4 * t * t * t;
  return 1 - pow(-2 * t + 2, 3) / 2;
}

function get_close_alpha() {
  if (!is_closing) return 1;

  let p = constrain(close_p / 0.72, 0, 1);
  let eased = ease_in_out(p);

  return lerp(1, 0.16, eased);
}

function update_ctrl_anim() {
  let speed = stage === 4 ? 0.0012 : 0.0038;

  view_show += (view_target - view_show) * speed;
  sys_show += (sys_target - sys_show) * speed;
}

function update_layout() {
  ui.margin = 28;

  ui.top_x = ui.margin;
  ui.top_y = 22;
  ui.top_w = width - ui.margin * 2;
  ui.top_h = 170;

  ui.body_y = ui.top_y + ui.top_h + 20;

  let gap = 20;
  let available_w = width - ui.margin * 2 - gap;

  let total = view_show + sys_show;
  if (total <= 0) total = 1;

  let view_ratio = view_show / total;
  let sys_ratio = sys_show / total;

  let left_w = available_w * view_ratio;
  let right_w = available_w * sys_ratio;

  let min_left = 520;
  let min_right = 420;

  left_w = max(min_left, left_w);
  right_w = max(min_right, right_w);

  if (left_w + right_w > available_w) {
    let scale = available_w / (left_w + right_w);
    left_w *= scale;
    right_w *= scale;
  }

  ui.left_x = ui.margin;
  ui.left_y = ui.body_y;
  ui.left_w = left_w;

  ui.right_x = ui.left_x + left_w + gap;
  ui.right_y = ui.body_y;
  ui.right_w = right_w;

  let panel_bottom = height - 72;
  let panel_h = panel_bottom - ui.body_y;

  ui.left_h = max(340, panel_h);
  ui.right_h = max(340, panel_h);

  ui.bar_x = ui.margin;
  ui.bar_y = height - 40;
  ui.bar_w = width - ui.margin * 2;
  ui.bar_h = 8;
}

// Drawing style helpers
function draw_grain() {
  push();
  noStroke();

  for (let i = 0; i < 180; i++) {
    fill(80, 60, 40, random(3, 10));
    ellipse(random(width), random(height), random(0.5, 1.6));
  }

  pop();
}

function draw_note(x, y, w, h, paper, border, rot = 0) {
  push();

  translate(x + w / 2, y + h / 2);
  rotate(rot);

  drawingContext.shadowOffsetX = 0;
  drawingContext.shadowOffsetY = 8;
  drawingContext.shadowBlur = 22;
  drawingContext.shadowColor = "rgba(70, 50, 35, 0.18)";

  rectMode(CENTER);
  noStroke();
  fill(paper);
  rect(0, 0, w, h, 9);

  drawingContext.shadowBlur = 0;

  stroke(border);
  strokeWeight(1);
  noFill();
  rect(0, 0, w, h, 9);

  pop();
}

function draw_tape(x, y, w, rot = 0) {
  push();

  translate(x, y);
  rotate(rot);

  noStroke();
  fill(245, 230, 175, 95);
  rect(-w / 2, -8, w, 16, 3);

  stroke(255, 255, 255, 38);
  strokeWeight(1);
  line(-w / 2 + 6, -3, w / 2 - 6, -3);

  pop();
}

function ink(a = 230) {
  if (stage === 4) return color(86, 32, 30, a);
  if (stage === 5) return color(82, 67, 43, a);
  if (stage === 6) return color(47, 74, 62, a);
  if (stage === 7 || mem_closed) return color(54, 72, 92, a);
  return color(64, 52, 38, a);
}

function input_y() {
  return ui.left_y + 154;
}

function title_font(size = 14) {
  textFont("Patrick Hand");
  textStyle(NORMAL);
  textSize(size);
}

function body_font(size = 13) {
  textFont("Quicksand");
  textStyle(NORMAL);
  textSize(size);
}

function body_bold(size = 13) {
  textFont("Quicksand");
  textStyle(BOLD);
  textSize(size);
}

function hand_font(size = 18) {
  textFont("Kalam");
  textStyle(NORMAL);
  textSize(size);
}

// Main canvas drawing
function draw_bg() {
  if (stage === 4) {
    background(48, 34, 34);
  } else if (stage === 5) {
    background(238, 232, 218);
  } else if (stage === 6) {
    background(232, 238, 229);
  } else if (stage === 7) {
    background(229, 235, 241);
  } else {
    background(236, 230, 216);
  }

  draw_grain();
}

function draw_record_panel() {
  push();

  if (is_closing) {
    drawingContext.globalAlpha = get_close_alpha();
  }

  draw_note(
    ui.top_x,
    ui.top_y,
    ui.top_w,
    ui.top_h,
    color(250, 244, 226, 238),
    color(190, 170, 130, 80),
    radians(-0.15)
  );

  draw_tape(ui.top_x + 92, ui.top_y + 8, 112, radians(-1.4));

  noStroke();
  fill(ink(210));
  textAlign(CENTER, TOP);
  title_font(20);
  text("what the memory leaves on the page", ui.top_x + ui.top_w / 2, ui.top_y + 15);

  let records = build_record_lines();
  let start_x = ui.top_x + 22;
  let start_y = ui.top_y + 50;
  let row_w = ui.top_w - 44;
  let max_lines = 4;

  for (let i = 0; i < min(max_lines, records.length); i++) {
    let record = records[i];
    let yy = start_y + i * 28;
    let alpha = record.archived ? 55 : map(i, 0, max_lines - 1, 220, 120);

    let paper_fill = color(255, 250, 225, alpha * 0.84);
    let paper_stroke = color(190, 160, 110, alpha * 0.28);
    let row_ink = ink(alpha);

    if (record.tone === "shifting") {
      paper_fill = color(250, 224, 219, alpha * 0.84);
      paper_stroke = color(190, 105, 95, alpha * 0.3);
      row_ink = color(95, 38, 36, alpha);
    } else if (record.tone === "pause") {
      paper_fill = color(250, 238, 198, alpha * 0.84);
      paper_stroke = color(180, 150, 80, alpha * 0.28);
      row_ink = color(90, 70, 38, alpha);
    } else if (record.tone === "downweighting") {
      paper_fill = color(224, 242, 226, alpha * 0.84);
      paper_stroke = color(120, 165, 130, alpha * 0.27);
      row_ink = color(44, 78, 60, alpha);
    } else if (record.tone === "receding") {
      paper_fill = color(224, 235, 247, alpha * 0.84);
      paper_stroke = color(120, 150, 190, alpha * 0.26);
      row_ink = color(50, 72, 100, alpha);
    }

    noStroke();
    fill(paper_fill);
    rect(start_x, yy - 2, row_w, 22, 5);

    stroke(paper_stroke);
    strokeWeight(1);
    noFill();
    rect(start_x, yy - 2, row_w, 22, 5);

    noStroke();
    fill(row_ink);
    body_bold(12);
    textAlign(CENTER, TOP);
    draw_one_line_center(record.text, start_x + row_w / 2, yy + 2, row_w - 28);
    textStyle(NORMAL);
  }

  if (records.length === 0) {
    fill(95, 75, 50, 145);
    body_bold(12);
    textAlign(CENTER, TOP);
    text("No material has surfaced yet.", ui.top_x + ui.top_w / 2, start_y + 8);
    textStyle(NORMAL);
  }

  pop();
}

function draw_panels() {
  push();

  if (is_closing) {
    drawingContext.globalAlpha = get_close_alpha();
  }

  draw_note(
    ui.left_x,
    ui.left_y,
    ui.left_w,
    ui.left_h,
    color(250, 244, 226, 245),
    color(190, 170, 130, 90),
    radians(-0.4)
  );

  draw_note(
    ui.right_x,
    ui.right_y,
    ui.right_w,
    ui.right_h,
    stage === 4 ? color(245, 218, 215, 245) : color(248, 238, 226, 240),
    stage === 4 ? color(170, 80, 80, 105) : color(190, 150, 120, 80),
    radians(0.5)
  );

  draw_tape(ui.left_x + ui.left_w / 2, ui.left_y + 7, 120, radians(-2));
  draw_tape(ui.right_x + ui.right_w / 2, ui.right_y + 7, 120, radians(1.6));

  noStroke();
  fill(ink(220));
  textAlign(LEFT, TOP);
  title_font(21);
  text("what I can still see", ui.left_x + 22, ui.left_y + 18);

  let dot_x = ui.right_x + 22;
  let dot_y = ui.right_y + 27;

  if (can_auto_stage() && !mem_closed && !is_closing) {
    fill(140, 60, 55, 50 + auto_pulse * 120);
    ellipse(dot_x, dot_y, 8 + auto_pulse * 12, 8 + auto_pulse * 12);
  } else {
    fill(120, 90, 70, 130);
    ellipse(dot_x, dot_y, 7, 7);
  }

  fill(stage === 4 ? color(95, 36, 34, 220) : color(95, 68, 48, 220));
  textAlign(LEFT, TOP);
  title_font(21);
  text("what keeps writing itself", ui.right_x + 38, ui.right_y + 18);

  pop();
}

function draw_echo_panel() {
  let x = ui.right_x + 20;
  let y = ui.right_y + 54;
  let w = ui.right_w - 40;
  let h = ui.right_h - 72;
  let main_y = input_y();

  auto_pulse = max(0, auto_pulse - 0.025);
  update_echo_ghosts();

  push();

  if (is_closing) {
    drawingContext.globalAlpha = get_close_alpha();
  }

  textAlign(LEFT, TOP);
  noStroke();

  let ghost_y = y + 70;
  let ghosts = echo_ghosts.slice(-18);

  for (let i = 0; i < ghosts.length; i++) {
    let g = ghosts[i];
    let age = millis() - g.born;
    let age_fade = map(age, 0, 35000, 1, 0.24, true);

    let stage_fade = 1;
    if (stage === 5) stage_fade = 0.62;
    if (stage === 6) stage_fade = 0.56;
    if (stage === 7 || mem_closed) stage_fade = 0.34;

    if (stage === 4) {
      fill(105, 38, 34, g.alpha * age_fade * stage_fade * g.weight);
      hand_font(g.size + 2);
    } else {
      fill(95, 75, 55, g.alpha * age_fade * stage_fade * g.weight);
      body_bold(g.size);
    }

    draw_one_line(g.text, x + g.x_offset, ghost_y + i * 18 + g.y_offset, w);
    textStyle(NORMAL);
  }

  let main_alpha = 245;
  let main_size = stage === 4 ? 23 : 19;

  if (stage === 5) {
    main_alpha = 225;
    main_size = 18;
  }

  if (stage === 6) {
    main_alpha = 188;
    main_size = 17;
  }

  if (stage === 7 || mem_closed) {
    main_alpha = 132;
    main_size = 15;
  }

  if (stage === 5 && s5_pause !== "" && !is_closing) {
    draw_s5_echo_text(x, main_y, w);
  } else {
    if (stage === 4) {
      fill(92, 28, 28, main_alpha);
      hand_font(main_size + 3);
    } else {
      fill(ink(main_alpha));
      hand_font(main_size + 2);
    }

    let jitter = stage === 4 && !is_closing ? loop_heat * 2.2 : 0;

    draw_multi_line(
      echo_text || empty_echo_text(),
      x + random(-jitter, jitter),
      main_y + random(-jitter, jitter),
      w,
      stage === 4 ? 34 : 30,
      stage === 4 ? 7 : 5
    );
  }

  if (stage === 4 && !is_closing) {
    draw_loop_residue(x, y, w, h);
  }

  pop();
}

function draw_s5_echo_text(x, main_y, w) {
  fill(115, 88, 42, 220);
  body_bold(12);

  if (s5_question === "") text("current paused version", x, main_y);
  else text("question small enough to hold", x, main_y);

  textStyle(NORMAL);

  fill(86, 66, 38, 225);
  hand_font(22);

  let s5_text = s5_question !== ""
    ? clean_mat(s5_question)
    : clean_mat(s5_pause);

  draw_multi_line(s5_text, x, main_y + 26, w, 30, 4);

  fill(120, 96, 65, 170);
  body_bold(12);
  draw_multi_line(echo_text, x, main_y + 138, w, 20, 3);
  textStyle(NORMAL);
}

function draw_loop_residue(x, y, w, h) {
  let versions = mem_log.filter(item => item.stage === 4).slice(-7);

  fill(105, 38, 34, 155);
  title_font(15);
  text("loop residue", x, y + h - 168);

  for (let i = 0; i < versions.length; i++) {
    let alpha = versions.length === 1 ? 55 : map(i, 0, versions.length - 1, 42, 110);
    fill(105, 38, 34, alpha);
    hand_font(11);
    draw_one_line(versions[i].system_output, x, y + h - 148 + i * 16, w);
  }
}

function draw_stage_bar() {
  let x = ui.bar_x;
  let y = height - 40;
  let w = ui.bar_w;
  let h = ui.bar_h;

  let progress = mem_closed ? 1 : constrain((stage - 1) / 6, 0, 1);

  push();
  noStroke();

  fill(ink(130));
  textAlign(RIGHT, BOTTOM);
  title_font(15);

  if (!mem_closed && !is_closing) text(stage_names[stage], x + w, y - 8);
  else if (is_closing) text("Returning to background", x + w, y - 8);
  else text("Returned to background", x + w, y - 8);

  fill(120, 90, 60, 28);
  rect(x, y, w, h, 999);

  fill(stage_color());
  rect(x, y, w * progress, h, 999);

  pop();
}

function draw_page_fade() {
  let p = constrain(close_p / 0.72, 0, 1);
  let eased = ease_in_out(p);

  close_content_fade = lerp(1, 0.16, eased);
  close_overlay_a = lerp(0, 165, eased);

  push();
  noStroke();

  fill(230, 235, 240, lerp(0, 140, eased));
  rect(0, 0, width, height);

  let cx = width / 2;
  let cy = height / 2;

  fill(185, 205, 225, lerp(0, 36, eased));
  ellipse(
    cx,
    cy,
    lerp(width * 1.05, width * 0.55, eased),
    lerp(height * 0.82, height * 0.42, eased)
  );

  fill(70, 82, 95, lerp(0, 168, eased));
  textAlign(CENTER, CENTER);
  title_font(26);
  text("The whole page is losing weight", cx, cy - 18);

  fill(80, 92, 105, lerp(0, 116, eased));
  body_bold(13);
  text("The memory remains, but the frame no longer holds it tightly.", cx, cy + 22);
  textStyle(NORMAL);

  pop();
}

function draw_s7_feedback() {
  if (!s7_feedback.active) return;
  if (stage !== 7) return;
  if (is_closing || mem_closed) return;
  if (!save_btn) return;

  let elapsed = frameCount - s7_feedback.start_frame;
  let p = constrain(elapsed / s7_feedback.duration, 0, 1);

  if (p >= 1) {
    s7_feedback.active = false;
    return;
  }

  let fade_in = constrain(p / 0.18, 0, 1);
  let fade_out = constrain((1 - p) / 0.35, 0, 1);
  let alpha = 130 * min(fade_in, fade_out);

  let btn_rect = save_btn.elt.getBoundingClientRect();
  let canvas_rect = canvas.elt.getBoundingClientRect();

  let x = btn_rect.left - canvas_rect.left + btn_rect.width / 2;
  let y = btn_rect.bottom - canvas_rect.top + 14;

  push();
  noStroke();
  fill(54, 92, 75, alpha);
  textAlign(CENTER, TOP);
  body_bold(12);
  text(s7_feedback.text || "Saved.", x, y);
  textStyle(NORMAL);
  pop();
}

// Closing animation
function update_close() {
  let elapsed = frameCount - close_start_frame;
  close_p = constrain(elapsed / 900, 0, 1);

  auto_on = false;

  view_target = 0.97;
  sys_target = 0.03;

  let p = ease_in_out(close_p);

  close_content_fade = get_close_alpha();
  close_overlay_a = lerp(0, 165, constrain(close_p / 0.72, 0, 1));

  for (let i = 0; i < echo_ghosts.length; i++) {
    echo_ghosts[i].alpha *= lerp(0.965, 0.91, p);
    echo_ghosts[i].weight *= lerp(0.965, 0.9, p);
    echo_ghosts[i].size *= lerp(0.997, 0.989, p);
    echo_ghosts[i].x_offset += 0.45 + p * 1.8;
    echo_ghosts[i].y_offset += 0.12 + p * 0.55;
  }

  for (let i = 0; i < mem_log.length; i++) {
    mem_log[i].weight = lerp(mem_log[i].weight || 1, 0.12, 0.018);

    if (mem_log[i].stage === 4 || mem_log[i].stage === 5) {
      mem_log[i].archived = true;
    }
  }

  if (close_p < 0.22) {
    echo_text = "Step 1 / New versions stop forming.";
  } else if (close_p < 0.46) {
    echo_text = "Step 2 / Old versions grow more transparent.";
  } else if (close_p < 0.72) {
    echo_text = "Step 3 / The current memory record becomes small.";
  } else {
    if (close_future === "") {
      close_future = future_note || "The next step can begin outside this memory.";
    }

    echo_text = "Step 4 / Attention turns toward what comes next.\n" + close_future;
  }

  if (close_p >= 1) {
    mem_closed = true;
    is_closing = false;
    echo_text = close_future || "The next step can begin outside this memory.";
    note_text = "The current loop is closed. The memory remains as a quiet background trace.";
    hide_all_controls();
  }
}

function draw_close_scene() {
  let raw_p = map(close_p, 0.72, 1, 0, 1, true);
  let p = ease_in_out(raw_p);

  background(
    lerp(229, 218, p),
    lerp(235, 228, p),
    lerp(241, 235, p)
  );

  draw_grain();

  push();
  noStroke();

  fill(255, 250, 238, lerp(40, 145, p));
  rect(0, 0, width, height);

  let cx = width / 2;
  let cy = lerp(height * 0.50, height * 0.36, p);

  let card_w = lerp(width * 0.62, 22, p);
  let card_h = lerp(height * 0.30, 22, p);
  let card_a = lerp(190, 18, p);

  rectMode(CENTER);

  let glow_w = lerp(width * 0.82, 80, p);
  let glow_h = lerp(height * 0.42, 80, p);

  fill(170, 195, 220, lerp(75, 20, p));
  ellipse(cx, cy, glow_w, glow_h);

  fill(170, 195, 220, lerp(38, 8, p));
  ellipse(cx, cy, glow_w * 1.4, glow_h * 1.4);

  noStroke();
  fill(245, 240, 225, card_a);
  rect(cx, cy, card_w, card_h, lerp(18, 999, p));

  stroke(130, 150, 170, lerp(95, 12, p));
  strokeWeight(lerp(1.2, 0.4, p));
  noFill();
  rect(cx, cy, card_w, card_h, lerp(18, 999, p));

  noStroke();

  let text_a = raw_p < 0.72
    ? lerp(235, 80, p)
    : lerp(80, 0, map(raw_p, 0.72, 1, 0, 1));

  fill(54, 72, 92, text_a);
  textAlign(CENTER, CENTER);
  hand_font(lerp(24, 9, p));
  text("The memory is receding", cx, cy - lerp(40, 8, p));

  fill(70, 86, 105, text_a * 0.72);
  body_bold(14);
  text("It does not disappear. It only leaves the centre of now.", cx, cy + lerp(40, 8, p));
  textStyle(NORMAL);

  if (raw_p > 0.48) {
    let dot_p = map(raw_p, 0.48, 1, 0, 1);
    let dot_y = height * 0.34;

    fill(120, 155, 190, 155 * dot_p);
    ellipse(cx, dot_y, lerp(2, 9, dot_p), lerp(2, 9, dot_p));

    fill(120, 155, 190, 35 * dot_p);
    ellipse(cx, dot_y, lerp(18, 70, dot_p), lerp(18, 70, dot_p));
  }

  fill(70, 86, 105, lerp(0, 130, p));
  textAlign(CENTER, CENTER);
  body_bold(12);
  text("This memory is being folded into quiet background experience", cx, height * 0.78);
  textStyle(NORMAL);

  pop();
}

function draw_closed() {
  background(226, 232, 238);
  draw_grain();

  push();
  noStroke();

  let cx = width / 2;

  fill(120, 155, 190, 110);
  ellipse(cx, height * 0.34, 8, 8);

  fill(120, 155, 190, 26);
  ellipse(cx, height * 0.34, 76, 76);

  fill(120, 155, 190, 10);
  ellipse(cx, height * 0.34, 150, 150);

  fill(54, 72, 92, 190);
  textAlign(CENTER, CENTER);
  hand_font(22);
  text(
    close_future || future_note || "The next step can begin outside this memory.",
    cx,
    height / 2 + 26
  );

  fill(80, 95, 110, 140);
  body_bold(12);
  text("This memory remains far away, soft enough not to occupy the frame.", cx, height / 2 + 70);
  textStyle(NORMAL);

  pop();
}

// DOM style
function style_dom() {
  for (let btn of all_btns()) {
    style_btn_base(btn);
  }

  input_box.style("font-size", "20px");
  input_box.style("padding", "10px 4px");
  input_box.style("border-radius", "0");
  input_box.style("outline", "none");
  input_box.style("font-family", "'Patrick Hand', 'Kalam', 'Quicksand', Arial, sans-serif");
  input_box.style("background", "transparent");
  input_box.style("border", "none");
  input_box.style("border-bottom", "1px solid rgba(100,80,55,0.45)");
  input_box.style("box-shadow", "none");
  input_box.style(
    "transition",
    "background 1.8s ease, color 1.8s ease, border 1.8s ease, opacity 2.2s ease, box-shadow 1.8s ease, filter 2.2s ease"
  );

  style_input();
}

function style_input() {
  if (!input_box) return;

  let is_disabled = input_box.elt.disabled;

  input_box.style(
    "transition",
    "background 1.8s ease, color 1.8s ease, border 1.8s ease, opacity 2.2s ease, box-shadow 1.8s ease, filter 2.2s ease"
  );

  input_box.style("border", "none");
  input_box.style("outline", "none");

  if (is_closing || mem_closed) {
    input_box.style("opacity", "0.08");
    input_box.style("filter", "blur(5px)");
    input_box.style("pointer-events", "none");
    input_box.style("background", "transparent");
    input_box.style("border-bottom", "1px solid rgba(95,120,150,0.08)");
    input_box.style("box-shadow", "none");
    return;
  }

  if (stage === 4) {
    let p_loop = constrain(loop_heat, 0, 1);
    let p_prompt = constrain(s4_prompt_i / max(1, s4_prompts.length - 1), 0, 1);
    let p = max(p_loop, p_prompt);

    input_box.style("background", "rgba(130, 45, 40, " + (0.035 + p * 0.035) + ")");
    input_box.style("color", "rgba(90,35,35," + (0.34 + p * 0.22) + ")");
    input_box.style("border-bottom", "1px dashed rgba(150,60,60," + (0.38 + p * 0.24) + ")");
    input_box.style("opacity", "0.62");
    input_box.style("filter", "grayscale(0.25)");
    input_box.style("box-shadow", "inset 0 -10px 16px rgba(120, 35, 35, 0.045)");
    input_box.style("cursor", "default");
    return;
  }

  if (stage === 7 && s7_ready_close) {
    input_box.style("background", "rgba(220, 232, 245, 0.18)");
    input_box.style("color", "rgba(55,72,92,0.62)");
    input_box.style("border-bottom", "1px dashed rgba(95,120,150,0.32)");
    input_box.style("opacity", "0.58");
    input_box.style("filter", "none");
    input_box.style("box-shadow", "none");
    input_box.style("cursor", "default");
    return;
  }

  if (is_disabled) {
    input_box.style("background", "rgba(120, 95, 70, 0.035)");
    input_box.style("color", "rgba(70,55,35,0.30)");
    input_box.style("border-bottom", "1px dashed rgba(100,80,55,0.18)");
    input_box.style("opacity", "0.34");
    input_box.style("filter", "grayscale(0.35)");
    input_box.style("box-shadow", "none");
    input_box.style("cursor", "default");
    return;
  }

  input_box.style("background", "rgba(255, 250, 230, 0.28)");
  input_box.style("color", "#3a3024");
  input_box.style("border-bottom", "1.5px solid rgba(95, 72, 42, 0.62)");
  input_box.style("opacity", "1");
  input_box.style("filter", "none");
  input_box.style("box-shadow", "0 8px 18px rgba(120, 95, 55, 0.08)");
  input_box.style("cursor", "text");
}

function style_btn_base(btn) {
  btn.style("font-size", "15px");
  btn.style("font-weight", "600");
  btn.style("padding", "9px 15px");
  btn.style("border-radius", "6px");
  btn.style("box-shadow", "2px 3px 8px rgba(80,60,40,0.16)");
  btn.style("cursor", "pointer");
  btn.style("font-family", "'Quicksand', Arial, sans-serif");
  btn.style("transform", "rotate(-0.4deg)");
  btn.style(
    "transition",
    "background 0.25s ease, color 0.25s ease, opacity 2.2s ease, transform 0.25s ease, filter 2.2s ease"
  );
}

function style_btn(btn, role) {
  style_btn_base(btn);

  if (role === "primary") {
    btn.style("background", "rgba(255, 246, 190, 0.96)");
    btn.style("color", "#3d3525");
    btn.style("border", "1px solid rgba(190, 160, 90, 0.55)");
  }

  if (role === "optional") {
    btn.style("background", "rgba(232, 242, 218, 0.95)");
    btn.style("color", "#2d3a28");
    btn.style("border", "1px solid rgba(150, 180, 125, 0.55)");
  }

  if (role === "system") {
    btn.style("background", "rgba(245, 212, 205, 0.95)");
    btn.style("color", "#4a2524");
    btn.style("border", "1px solid rgba(190, 105, 95, 0.55)");
  }

  if (role === "identify") {
    btn.style("background", "rgba(250, 230, 168, 0.95)");
    btn.style("color", "#3e3218");
    btn.style("border", "1px solid rgba(190, 150, 70, 0.58)");
  }

  if (role === "exit") {
    btn.style("background", "rgba(218, 232, 246, 0.96)");
    btn.style("color", "#24354a");
    btn.style("border", "1px solid rgba(130, 160, 195, 0.58)");
  }

  if (role === "danger") {
    btn.style("background", "rgba(220, 185, 180, 0.96)");
    btn.style("color", "#4b2020");
    btn.style("border", "1px solid rgba(160, 70, 70, 0.6)");
  }
}

function apply_btn_styles() {
  for (let btn of all_btns()) {
    style_btn(btn, "primary");
  }

  style_btn(add_frag_btn, "primary");
  style_btn(next_btn, "primary");
  style_btn(sum_btn, "primary");

  style_btn(skip_s2_btn, "optional");
  style_btn(reason_btn, "optional");
  style_btn(shift_btn, "optional");

  for (let btn of cand_btns) {
    if (stage === 3) style_btn(btn, "optional");
    else style_btn(btn, "system");
  }

  style_btn(compare_a_btn, "system");
  style_btn(compare_b_btn, "system");
  style_btn(stop_btn, "danger");

  style_btn(frag_btn, "identify");
  style_btn(recon_btn, "identify");
  style_btn(enlarged_btn, "identify");
  style_btn(s5_rewrite_btn, "optional");

  style_btn(rewrite_btn, stage === 6 && !rec_state.judge ? "primary" : "optional");
  style_btn(archive_btn, stage === 6 && !rec_state.archive ? "primary" : "optional");
  style_btn(keep_btn, "optional");
  style_btn(edge_btn, "optional");

  style_btn(save_btn, s7_ready_close ? "exit" : "optional");

  if (stage === 4 && can_next_stage()) {
    style_btn(next_btn, "identify");
  }
}

function place_dom() {
  let pad = 24;
  let inner_w = ui.left_w - pad * 2;

  let input_w = constrain(inner_w * 0.82, 300, inner_w);
  let input_x = ui.left_x + 42;
  let y = input_y();

  input_box.position(input_x, y);
  input_box.size(input_w, 54);

  let visible_btns = visible_btns_now();

  let start_y = y + 122;
  let max_row_w = input_w + 70;

  let rows = [];
  let row = [];
  let row_w = 0;

  let gap_x = 12;
  let row_gap = 14;

  for (let btn of visible_btns) {
    let bw = btn_w(btn);

    if (btn === save_btn) {
      bw = min(max_row_w, max(260, bw));
    }

    if (row.length === 0) {
      row.push({ btn, w: bw });
      row_w = bw;
    } else if (row_w + gap_x + bw <= max_row_w) {
      row.push({ btn, w: bw });
      row_w += gap_x + bw;
    } else {
      rows.push(row);
      row = [{ btn, w: bw }];
      row_w = bw;
    }
  }

  if (row.length > 0) {
    rows.push(row);
  }

  rows = rows.slice(0, 4);

  for (let r = 0; r < rows.length; r++) {
    let current_row = rows[r];
    let yy = start_y + r * (42 + row_gap);
    let xx = ui.left_x + 42;

    for (let item of current_row) {
      item.btn.position(xx, yy);
      item.btn.size(item.w, 42);
      xx += item.w + gap_x;
    }
  }
}

function btn_w(btn) {
  let label = btn.html();
  let len = max(5, label.length);

  return constrain(48 + len * 9, 150, 420);
}

function visible_btns_now() {
  return all_btns().filter(btn => btn.elt.style.display !== "none");
}

function all_btns() {
  return [
    add_frag_btn,
    next_btn,
    sum_btn,
    skip_s2_btn,
    reason_btn,
    shift_btn,
    ...cand_btns,
    compare_a_btn,
    compare_b_btn,
    stop_btn,
    frag_btn,
    recon_btn,
    enlarged_btn,
    s5_rewrite_btn,
    rewrite_btn,
    archive_btn,
    keep_btn,
    edge_btn,
    save_btn
  ];
}

function hide_stage_btns() {
  for (let btn of all_btns()) {
    btn.hide();
  }
}

function hide_all_controls() {
  input_box.hide();
  hide_stage_btns();
}

function fade_dom_for_close() {
  if (dom_fade_started) return;

  dom_fade_started = true;

  let controls = [input_box, ...all_btns()];

  for (let el of controls) {
    if (!el) continue;

    el.style("transition", "opacity 2.2s ease, filter 2.2s ease");
    el.style("opacity", "0.08");
    el.style("filter", "blur(5px)");
    el.style("pointer-events", "none");
  }

  setTimeout(() => {
    hide_all_controls();
  }, 2200);
}

function unlock_btns() {
  if (is_closing || mem_closed) return;

  for (let btn of all_btns()) {
    if (btn.elt.style.display !== "none") {
      btn.removeAttribute("disabled");
      btn.style("opacity", "1");
      btn.style("pointer-events", "auto");
      btn.style("filter", "none");
      btn.style("font-weight", "600");
    }
  }

  if (stage === 3 && detail === "") {
    for (let i = 0; i < cand_btns.length; i++) {
      if (i >= 2 || !cands[i]) {
        cand_btns[i].attribute("disabled", "");
        cand_btns[i].style("opacity", "0.55");
      }
    }
  }

  if (stage === 4) {
    input_box.attribute("disabled", "");
  }

  if (stage === 5) {
    if (id_type === "" || s5_question !== "") {
      input_box.attribute("disabled", "");
    }
  }

  if (stage === 6 && !s6_first_done()) {
    input_box.attribute("disabled", "");
  }

  if (stage === 7 && save_btn) {
    save_btn.removeAttribute("disabled");
    save_btn.style("opacity", "1");
    save_btn.style("pointer-events", "auto");
    save_btn.style("z-index", "20");
    save_btn.style("filter", "none");
    save_btn.style("font-weight", "600");
  }
}

function update_buttons() {
  if (mem_closed) {
    hide_all_controls();
    return;
  }

  if (is_closing) {
    fade_dom_for_close();
    return;
  }

  hide_stage_btns();
  input_box.show();

  next_btn.hide();

  update_btn_labels();
  update_stage_buttons();

  unlock_btns();
  style_input();
  apply_btn_styles();
  place_dom();
}

function update_btn_labels() {
  add_frag_btn.html("Leave it here");
  sum_btn.html("Let an outline form");

  skip_s2_btn.html("Let the detail surface by itself");
  reason_btn.html("Add one possible cause");
  shift_btn.html("Leave one direction of change");

  frag_btn.html("It is a memory fragment");
  recon_btn.html("It is a reconstruction");
  enlarged_btn.html("It is an enlarged detail");

  s5_rewrite_btn.html(
    s5_question === ""
      ? "Let the judgement become a smaller question"
      : "The smaller question is held"
  );

  archive_btn.html(
    rec_state.archive
      ? "Memory reconstruction has moved away"
      : "Let this memory reconstruction move away"
  );

  rewrite_btn.html(
    rec_state.judge
      ? "The judgement has receded"
      : "Do not let the judgement speak for me"
  );

  keep_btn.html("Keep one clear piece");
  edge_btn.html("Give reflection a soft edge");

  compare_a_btn.html("Look at it again");
  compare_b_btn.html("Approach from another side");
  stop_btn.html("Let it stop here");
}

function update_stage_buttons() {
  if (stage === 1) {
    add_frag_btn.show();
  }

  if (stage === 2) {
    if (refl_sum === "") {
      sum_btn.show();
    } else {
      skip_s2_btn.show();

      if (refl_reason === "") reason_btn.show();
      if (refl_shift === "") shift_btn.show();

      next_btn.show();
      next_btn.html("Allow it to stay unclear");
    }
  }

  if (stage === 3) {
    update_s3_buttons();
  }

  if (stage === 4) {
    input_box.attribute("disabled", "");

    if (can_next_stage()) {
      next_btn.show();
      next_btn.html("Pause the loop");
    } else {
      compare_a_btn.show();
      compare_b_btn.show();
      stop_btn.show();
    }
  } else {
    input_box.removeAttribute("disabled");
  }

  if (stage === 5) {
    update_s5_buttons();
  }

  if (stage === 6) {
    update_s6_buttons();
  }

  if (stage === 7) {
    update_s7_buttons();
  }
}

function update_s3_buttons() {
  if (detail === "") {
    for (let i = 0; i < cand_btns.length; i++) {
      if (i >= 2) {
        cand_btns[i].hide();
        continue;
      }

      cand_btns[i].show();

      if (cands[i]) {
        if (i === 0) cand_btns[i].html("Gently enlarge it and observe it");
        else if (i === 1) cand_btns[i].html("Try one very small adjustment");

        cand_btns[i].removeAttribute("disabled");
      } else {
        cand_btns[i].html("Approaching a detail");
        cand_btns[i].attribute("disabled", "");
      }
    }

    next_btn.hide();
  } else {
    next_btn.show();
    next_btn.html("Let it enter the return");
  }
}

function update_s5_buttons() {
  if (id_type === "") {
    input_box.attribute("disabled", "");
    frag_btn.show();
    recon_btn.show();
    enlarged_btn.show();
  } else if (s5_question === "") {
    input_box.removeAttribute("disabled");
    s5_rewrite_btn.show();
  } else {
    input_box.attribute("disabled", "");
    next_btn.show();
    next_btn.html("Give it a quieter place");
  }
}

function update_s6_buttons() {
  if (!s6_first_done()) {
    input_box.attribute("disabled", "");

    if (!rec_state.archive) archive_btn.show();
    if (!rec_state.judge) rewrite_btn.show();
  } else {
    input_box.removeAttribute("disabled");
    keep_btn.show();
    edge_btn.show();
    next_btn.hide();
  }
}

function update_s7_buttons() {
  input_box.removeAttribute("disabled");
  save_btn.show();
  save_btn.removeAttribute("disabled");

  save_btn.style("opacity", "1");
  save_btn.style("pointer-events", "auto");
  save_btn.style("transform", "rotate(-0.4deg)");
  save_btn.style("filter", "none");
  save_btn.style("z-index", "20");
  save_btn.style("font-weight", "600");

  if (s7_ready_close) {
    save_btn.html("Let the memory recede");
    style_btn(save_btn, "exit");
  } else {
    save_btn.html("Save this experience");
    style_btn(save_btn, "optional");
  }
}

function update_prompt() {
  if (stage === 1) {
    input_box.attribute("placeholder", "A few keywords, emotional traces, a sentence still echoing, moments once noticed....");
  } else if (stage === 2) {
    input_box.attribute("placeholder", "Maybe there is a quiet thread connecting it.");
  } else if (stage === 3) {
    if (detail === "") input_box.attribute("placeholder", "There is still one detail pulling at me.");
    else input_box.attribute("placeholder", "This detail still has not left. Does it point to something deeper?");
  } else if (stage === 4) {
    input_box.attribute("placeholder", s4_prompt());
  } else if (stage === 5) {
    if (id_type === "") input_box.attribute("placeholder", "What does this paused version resemble?");
    else if (s5_question === "") input_box.attribute("placeholder", "Let the heavy judgement become one smaller question.");
    else input_box.attribute("placeholder", "The version is held still. Its edge is visible now.");
  } else if (stage === 6) {
    if (!s6_first_done()) input_box.attribute("placeholder", "The field of view opens again.");
    else input_box.attribute("placeholder", "Keep the clear piece that can still be carried.");
  } else if (stage === 7) {
    if (s7_ready_close) input_box.attribute("placeholder", "The trace is ready to move into the far background.");
    else input_box.attribute("placeholder", "A thought for what comes next may be gently written here.");
  }
}

function s6_first_done() {
  return rec_state.archive && rec_state.judge;
}

function s4_prompt() {
  return s4_prompts[s4_prompt_i % s4_prompts.length];
}

function next_s4_prompt() {
  if (stage !== 4) return;

  s4_prompt_i++;

  if (s4_prompt_i >= s4_prompts.length) {
    s4_prompt_i = s4_prompts.length - 1;
  }

  update_prompt();
}

// Record panel text
function build_record_lines() {
  let result = [];
  let recent = mem_log.slice(-6);

  for (let i = 0; i < recent.length; i++) {
    let item = recent[i];

    result.push({
      text: make_record(item, i),
      stage: item.stage || stage,
      tone: record_tone(item.stage || stage),
      weight: item.weight || 1,
      archived: item.archived || false
    });
  }

  if (stage === 5 && s5_pause !== "" && s5_question === "") {
    result.push({
      text: make_s5_record({
        stage: 5,
        system_output: s5_pause,
        viewer_material: s5_pause,
        selected_detail: detail,
        memory_type: id_type || "paused version",
        seed: s5_seed
      }, result.length),
      stage: 5,
      tone: "pause",
      weight: 0.75,
      archived: false
    });
  }

  if (stage === 5 && s5_question !== "") {
    result.push({
      text: make_s5_record({
        stage: 5,
        system_output: s5_question,
        viewer_material: s5_question,
        selected_detail: detail,
        memory_type: "concrete question",
        seed: s5_seed + 1
      }, result.length),
      stage: 5,
      tone: "pause",
      weight: 0.72,
      archived: false
    });
  }

  if (stage === 6) {
    result.push({
      text: make_s6_record({
        stage: 6,
        viewer_material: clear_piece || s5_question || detail,
        system_output: echo_text,
        selected_detail: detail,
        archived: false,
        seed: s6_seed
      }, result.length),
      stage: 6,
      tone: "downweighting",
      weight: 0.58,
      archived: false
    });
  }

  if (stage === 7 && !mem_closed && !is_closing) {
    result.push({
      text: make_s7_record({
        stage: 7,
        viewer_material: saved_exp || future_note || clear_piece,
        system_output: echo_text,
        selected_detail: detail,
        archived: false,
        seed: s7_seed
      }, result.length),
      stage: 7,
      tone: "receding",
      weight: 0.38,
      archived: false
    });
  }

  return result.slice(-6);
}

function make_record(item, visible_i = 0) {
  if (item.outline_record && item.outline_record.trim() !== "") {
    return polish_record(item.outline_record, item.stage || stage);
  }

  let item_stage = item.stage || stage;
  let seed = item.seed || item.timestamp || visible_i * 37 + item_stage * 53 + frameCount;

  if (item_stage === 1) return make_s1_record(item, seed);
  if (item_stage === 2) return make_s2_record(item, seed);
  if (item_stage === 3) return make_s3_record(item, seed);
  if (item_stage === 4) return make_s4_record(item, seed);
  if (item_stage === 5) return make_s5_record(item, seed);
  if (item_stage === 6) return make_s6_record(item, seed);
  if (item_stage === 7) return make_s7_record(item, seed);

  return "The material rests for a moment in one possible shape.";
}

function polish_record(value, item_stage) {
  if (!value) return "";

  let text = String(value).trim();

  if (item_stage === 4) {
    let replacements = [
      ["softly", ""],
      ["gently", ""],
      ["quietly", ""],
      ["drifts toward the background", "returns to the centre"],
      ["is folded into quiet experience", "is pulled back into the loop"],
      ["voice becomes softer", "stays active"],
      ["no longer holds the centre", "keeps taking the centre"]
    ];

    for (let pair of replacements) {
      text = text.split(pair[0]).join(pair[1]);
    }

    return text.replace(/\s+/g, " ").trim();
  }

  let replacements = [
    ["is kept as a loose fragment", "stays loose near the surface"],
    ["is kept", "is held softly"],
    ["forms a temporary outline", "finds a light edge"],
    ["becomes a temporary outline", "gathers into a light outline"],
    ["gains weight", "grows heavier in the frame"],
    ["begins to recede", "lowers its voice"],
    ["recedes", "moves farther back"],
    ["is reconstructed again", "returns in another shape"],
    ["is pulled back into the loop", "finds the old doorway again"],
    ["is paused as a version", "is held still as one possible shape"],
    ["not as final fact", "not as the whole truth"],
    ["its authority is lowered", "its voice becomes softer"],
    ["is saved as low-weight experience", "is folded into quiet experience"],
    ["moves into the background", "drifts toward the background"],
    ["no longer central", "no longer holds the centre"],
    ["the wider event", "the wider room of the event"],
    ["the whole event", "the whole room of the event"],
    ["self-judgement", "heavy judgement"],
    ["concrete question", "one question small enough to hold"],
    ["usable material", "a clear piece that can still be carried"],
    ["The record keeps", "The record holds"],
    ["the record keeps", "the record holds"],
    ["The loop pauses", "The loop grows quiet"],
    ["the loop pauses", "the loop grows quiet"]
  ];

  for (let pair of replacements) {
    text = text.split(pair[0]).join(pair[1]);
  }

  if (item_stage === 5) {
    text = text
      .replace("is named softly", "is named in a quiet light")
      .replace("is held still", "is held still on the surface")
      .replace("one possible shape", "one made shape");
  }

  if (item_stage === 6) {
    text = text
      .replace("becomes softer", "becomes softer and easier to carry")
      .replace("is given a quieter place", "is given a quieter place in the room")
      .replace("is kept as a clear piece", "is kept as a clear piece with a softer edge");
  }

  if (item_stage === 7) {
    text = text
      .replace("drifts toward the background", "drifts toward the far background")
      .replace("folded into quiet experience", "folded into quiet background experience")
      .replace("the centre opens", "the centre opens like a small room")
      .replace("attention turns outward", "attention turns outward, toward the next opening");
  }

  return text.trim();
}

function record_op(item_stage, seed) {
  let ops = {
    1: ["fragments", "sense_echo", "open_line", "float"],
    2: ["outline", "cause", "small_shift", "open_cause"],
    3: ["foreground", "fade", "stick", "narrow", "self_measure"],
    4: ["compress", "fix_fail", "compare_trap", "cause_loop", "demand", "id_shift", "exit_fail"],
    5: ["pause", "name", "separate", "question"],
    6: ["lower", "return", "keep", "limit", "widen"],
    7: ["archive", "distance", "future", "experience", "exit"]
  };

  let list = ops[item_stage] || ["neutral"];
  return list[abs(floor(seed)) % list.length];
}

function fill_record(pattern, data) {
  let text = pattern;

  text = text.replaceAll("{material}", short_text(data.material || "this material", 48));
  text = text.replaceAll("{detail}", short_text(data.detail || data.material || "one detail", 48));
  text = text.replaceAll("{summary}", short_text(data.summary || "the event", 48));
  text = text.replaceAll("{reason}", short_text(data.reason || "one possible cause", 48));
  text = text.replaceAll("{adjustment}", short_text(data.adjustment || "one possible adjustment", 48));
  text = text.replaceAll("{question}", short_text(data.question || "one small question", 56));
  text = text.replaceAll("{trace}", short_text(data.trace || data.material || "one trace", 48));
  text = text.replaceAll("{background}", short_text(data.background || "the surrounding material", 48));
  text = text.replaceAll("{future}", short_text(data.future || "the next step", 48));

  return polish_record(text, stage);
}

function pick_record(patterns, seed, data) {
  if (!patterns || patterns.length === 0) {
    return "The material is briefly held as a soft temporary shape.";
  }

  let text = patterns[abs(floor(seed / 9)) % patterns.length];
  return fill_record(text, data);
}

function record_data(item) {
  let viewer = clean_mat(item.viewer_material || "", "");
  let system = clean_mat(item.system_output || "", "");
  let item_detail = clean_mat(item.selected_detail || detail || "", "");

  let summary = clean_mat(refl_sum || frags.join(" / ") || viewer || "the event");
  let reason = clean_mat(refl_reason || detail_reason || "one possible cause");
  let adjustment = clean_mat(refl_shift || "one possible adjustment");
  let question = clean_mat(s5_question || clear_piece || "", "");
  let future = clean_mat(future_note || input_box.value().trim() || "the next step");
  let trace = clean_mat(system || viewer || item_detail || summary, "one trace");

  let background = clean_mat(
    [
      frags.join(" / "),
      refl_sum,
      refl_reason,
      refl_shift
    ].filter(x => x && x.trim() !== "").join(" / "),
    "the surrounding material"
  );

  let material = viewer || item_detail || system || summary || "this material";

  return {
    viewer,
    system,
    detail: item_detail,
    summary,
    reason,
    adjustment,
    question,
    future,
    trace,
    background,
    material
  };
}

function make_s1_record(item, seed) {
  let data = record_data(item);
  let op = record_op(1, seed);

  let patterns = {
    fragments: [
      "{material} stays beside the other fragments, not yet asked to explain itself.",
      "{material} is left loose, before any version begins to harden.",
      "{material} appears first, still separate from the shape of the event."
    ],
    sense_echo: [
      "{trace} stays closer to sensation than explanation.",
      "A small trace of {material} touches the surface, then remains unfinished.",
      "{material} arrives as atmosphere, not yet as a story."
    ],
    open_line: [
      "{material} stops before it becomes a complete sentence.",
      "The record holds {material} as an unfinished piece.",
      "{material} remains open, with no fixed order around it."
    ],
    float: [
      "{material} and {background} sit beside each other without hierarchy.",
      "Several fragments are visible at once; none has taken the centre.",
      "{material} is only one small piece in a loose weather of memory."
    ]
  };

  return pick_record(patterns[op], seed, data);
}

function make_s2_record(item, seed) {
  let data = record_data(item);
  let op = record_op(2, seed);

  let patterns = {
    outline: [
      "{summary} gathers into a light outline, still soft enough to revise.",
      "{material} is placed inside an event shape, not inside judgement.",
      "The scattered material gathers briefly around {summary}, then leaves room around the edge."
    ],
    cause: [
      "{reason} is added as one soft thread, not the final explanation.",
      "A loose bridge forms between {material} and {reason}.",
      "{reason} helps the event become readable, but it does not close it."
    ],
    small_shift: [
      "{adjustment} points forward without turning into blame.",
      "The record holds {adjustment} as a direction, not a verdict.",
      "{material} now has one possible direction resting beside it."
    ],
    open_cause: [
      "{material} connects with {background}, but the relation stays movable.",
      "A light relation forms; the event can still change shape.",
      "{summary} becomes readable for a moment, then remains adjustable."
    ]
  };

  return pick_record(patterns[op], seed, data);
}

function make_s3_record(item, seed) {
  let data = record_data(item);
  let op = record_op(3, seed);

  let patterns = {
    foreground: [
      "{detail} grows brighter while the wider outline lowers its voice.",
      "{detail} grows heavier; {background} begins to dim.",
      "The record narrows toward {detail}, though the event is wider than this."
    ],
    fade: [
      "{adjustment} is still possible, but it waits farther behind {detail}.",
      "{background} fades slightly while {detail} grows more exact.",
      "The usable outline dims as one local part becomes brighter."
    ],
    stick: [
      "{reason} gathers around {detail}, making the edge harder to leave.",
      "{reason} was one possible thread; now it starts to cling to {detail}.",
      "{detail} receives more weight because {reason} has not settled."
    ],
    narrow: [
      "Attention keeps leaning toward {detail}; the room around it contracts.",
      "{material} holds the front of the frame, leaving less room for the rest.",
      "The event is still larger, but {detail} now pulls the eye."
    ],
    self_measure: [
      "{detail} is still local, but it begins to sound larger than itself.",
      "A small judgement gathers around {detail}, not yet fully formed.",
      "{material} starts to lean from event detail toward self-measurement."
    ]
  };

  return pick_record(patterns[op], seed, data);
}

function make_s4_record(item, seed) {
  let data = record_data(item);
  let op = record_op(4, seed);

  if (!data.detail || data.detail === "one detail") {
    data.detail = data.material || data.trace || "one repeated point";
  }

  let patterns = {
    compress: [
      "{summary} folds inward around {detail}; the rest of the room grows quiet.",
      "Several parts gather inside {detail}, as if one point could hold the whole event.",
      "{detail} now carries more weight than its original size allowed.",
      "The wider outline folds inward until mostly {detail} remains."
    ],
    fix_fail: [
      "{adjustment} begins as a correction, then becomes another demand.",
      "The corrected version still circles {detail}.",
      "One better version seems near, then moves farther away.",
      "{material} is adjusted again, but the pressure does not close."
    ],
    compare_trap: [
      "Two echoes remain open around {detail}; neither one becomes an exit.",
      "{detail} is checked against another possible shape, and comparison keeps breathing.",
      "The difference between versions becomes smaller, but the need to compare grows larger.",
      "{reason} and {adjustment} begin to compete, leaving {detail} bright again."
    ],
    cause_loop: [
      "{reason} almost explains the event, then needs explaining again.",
      "The cause does not close the loop; it gives {detail} another entrance.",
      "{material} keeps returning through the question of why.",
      "Each reason opens another reason behind it."
    ],
    demand: [
      "{adjustment} stops being a direction and becomes a demand.",
      "What could be changed starts to sound like what should already have been done.",
      "{material} is measured against a version that keeps moving away.",
      "The next improvement becomes another way to return."
    ],
    id_shift: [
      "{detail} starts to sound less like an event detail and more like a private measure.",
      "A local detail begins to glow beyond its proper size.",
      "{detail} is treated like evidence, though it was only one small part.",
      "{adjustment} turns from a possible next step into a private measurement."
    ],
    exit_fail: [
      "The attempt to stop leaves a mark, becoming another way back to {detail}.",
      "Stopping does not erase the loop; it leaves a small doorway behind.",
      "{detail} quiets for a moment, then the quiet itself becomes part of the version.",
      "The failed exit is stored beside {detail}, and the loop enters through it again."
    ]
  };

  return pick_record(patterns[op], seed, data);
}

function make_s5_record(item, seed) {
  let data = record_data(item);
  let op = record_op(5, seed);

  if (s5_question !== "") {
    data.question = s5_question;
    op = "question";
  }

  let patterns = {
    pause: [
      "{material} is held still on the surface, one made shape among many.",
      "The moving version pauses; {detail} can finally be seen without being obeyed.",
      "{trace} stops long enough for its edge to appear."
    ],
    name: [
      "{material} is named in a quiet light, not as the whole truth.",
      "The looped material shows its seams around {detail}.",
      "{trace} becomes visible as something made, with its small joins still showing."
    ],
    separate: [
      "The judgement loosens from {detail}; the whole event becomes less fixed.",
      "{material} is no longer allowed to speak for the whole self.",
      "The record separates the concrete material from the enlarged judgement."
    ],
    question: [
      "{question} stays as one question small enough to hold, not a total judgement.",
      "The abstract judgement narrows into {question}.",
      "{question} gives the version a visible edge instead of a verdict."
    ]
  };

  return pick_record(patterns[op], seed, data);
}

function make_s6_record(item, seed) {
  let data = record_data(item);
  let op = record_op(6, seed);

  if (item.archived || rec_state.archive) {
    op = "lower";
  }

  if (clear_piece !== "") {
    data.material = clear_piece;
  }

  if (s5_question !== "") {
    data.question = s5_question;
  }

  let patterns = {
    lower: [
      "{material} remains in the record, but its voice becomes softer and easier to carry.",
      "The returning version is not deleted; it is given a quieter place in the room.",
      "{detail} drifts away from the centre while still remaining visible.",
      "The record holds the version, but it no longer leads the room."
    ],
    return: [
      "{detail} is placed back inside {summary}.",
      "{question} returns to the size of the event instead of judging the whole self.",
      "The wider event opens again around {detail}.",
      "{summary} becomes larger than the repeated detail again."
    ],
    keep: [
      "{material} is kept as a clear piece with a softer edge, without becoming proof.",
      "One clear piece remains: {material}; the rest can stay lighter.",
      "{adjustment} is kept as a practical direction, not a demand.",
      "The record saves what can still help, and lowers what keeps circling."
    ],
    limit: [
      "Reflection around {detail} is given a soft edge.",
      "{question} can be looked at, but it does not need infinite versions.",
      "The record gives the loop less room to continue.",
      "{material} stays inside a boundary, no longer asking to be optimised forever."
    ],
    widen: [
      "The room opens around {detail} again.",
      "{background} comes back into the frame, wider than the repeated point.",
      "{detail} becomes one part of the room again, not the whole room.",
      "The field widens; {material} can be carried without becoming a verdict."
    ]
  };

  return pick_record(patterns[op], seed, data);
}

function make_s7_record(item, seed) {
  let data = record_data(item);
  let op = record_op(7, seed);

  if (saved_exp !== "") {
    data.material = saved_exp;
  }

  if (future_note !== "") {
    data.adjustment = future_note;
    data.future = future_note;
  }

  let patterns = {
    archive: [
      "{material} is folded into quiet background experience.",
      "{material} remains available, but no longer holds the centre.",
      "The record holds {material} without asking it to continue."
    ],
    distance: [
      "{trace} drifts toward the far background of the frame.",
      "{detail} becomes smaller, farther, and less demanding.",
      "The memory keeps one quiet trace, while the centre opens like a small room."
    ],
    future: [
      "Attention leaves {material} and begins to face {future}.",
      "{material} stays behind as experience; {future} becomes reachable.",
      "The event no longer holds the whole frame; {future} opens ahead."
    ],
    experience: [
      "{material} becomes a quiet note at the edge of the room.",
      "The trace is saved, but it no longer asks for the whole frame.",
      "{material} rests in the background, soft enough to leave."
    ],
    exit: [
      "The memory keeps a small light, and the path opens beyond it.",
      "{future} begins outside the old version.",
      "The record does not close by force; it simply grows distant enough to release."
    ]
  };

  return pick_record(patterns[op], seed, data);
}

function clean_mat(value, fallback = "this material") {
  let text = clean_record(value || "");
  text = text.replace(/^["“”']+|["“”']+$/g, "");
  text = text.trim();

  return text || fallback;
}

function clean_record(text) {
  if (!text) return "";

  return String(text)
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/<think>[\s\S]*/g, "")
    .replace(/[\s\S]*<\/think>/g, "")
    .replace(/Original material[:：]/g, "")
    .replace(/Brief outline[:：]/g, "")
    .replace(/Possible reason[:：]/g, "")
    .replace(/Possible adjustment[:：]/g, "")
    .replace(/Selected detail[:：]/g, "")
    .replace(/Viewer reflection[:：]/g, "")
    .replace(/Current paused version[:：]/g, "")
    .replace(/Identified type[:：]/g, "")
    .replace(/Concrete question[:：]/g, "")
    .replace(/Still usable material[:：]/g, "")
    .replace(/Saved experience[:：]/g, "")
    .replace(/Future direction[:：]/g, "")
    .replace(/^["“”']+|["“”']+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function record_tone(item_stage) {
  if (item_stage === 1 || item_stage === 2) return "organising";
  if (item_stage === 3 || item_stage === 4) return "shifting";
  if (item_stage === 5) return "pause";
  if (item_stage === 6) return "downweighting";
  if (item_stage === 7) return "receding";

  return "neutral";
}

// Stage actions
function add_frag() {
  if (stage !== 1) {
    note_text = "These materials can only be left at the beginning.";
    return;
  }

  let value = input_box.value().trim();

  if (value === "") {
    note_text = "Leave one word, one sentence, or one feeling that has not faded.";
    return;
  }

  let parts = value
    .split(/[,、\/\n]+/)
    .map(item => item.trim())
    .filter(item => item.length > 0);

  if (parts.length === 0) parts = [value];
  if (parts.length > 5) parts = parts.slice(0, 5);

  frags = parts;
  input_box.value("");

  echo_text = "These fragments are left here.\nThey do not explain themselves yet. They only float for now.";
  note_text = "";

  add_trace(echo_text, "");

  stage = 2;
  gen_count = 0;
  last_auto_ms = millis();

  update_ctrl(false);
  update_mem_params();
  update_prompt();
  update_buttons();
}

function save_refl_sum() {
  if (stage !== 2) return;

  let value = input_box.value().trim();

  if (value === "") {
    note_text = "Write a light outline first.";
    return;
  }

  refl_sum = value;
  recon_mode = "viewer_reflection";

  echo_text = "A light outline has formed around the memory.\nIt still stays at the level of the event, soft enough to change.";
  note_text = "The outline has formed. You may add one possible cause, or leave one place that could be adjusted.";

  input_box.value("");
  last_auto_ms = millis();

  add_trace(echo_text, "");
  update_buttons();
  update_prompt();
}

function save_refl_reason() {
  if (stage !== 2) return;

  let value = input_box.value().trim();

  if (value === "") {
    note_text = "You may write one possible cause, but it does not need to become the only explanation.";
    return;
  }

  refl_reason = value;
  recon_mode = "viewer_reflection";

  echo_text = "One possible cause is placed beside the outline.\nIt helps the event become readable, but it does not close the shape.";
  note_text = "The cause has been added. It remains an adjustable explanation.";

  input_box.value("");
  last_auto_ms = millis();

  add_trace(echo_text, "");
  update_buttons();
  update_prompt();
}

function save_refl_shift() {
  if (stage !== 2) return;

  let value = input_box.value().trim();

  if (value === "") {
    note_text = "You may write one place that could still be adjusted.";
    return;
  }

  refl_shift = value;
  recon_mode = "viewer_reflection";

  echo_text = "One possible direction is left here.\nIt points forward without becoming a judgement.";
  note_text = "The adjustable part has been added. Now the detail can surface by itself.";

  input_box.value("");
  last_auto_ms = millis();

  add_trace(echo_text, "");
  update_buttons();
  update_prompt();
}

function skip_s2() {
  if (stage !== 2) return;

  if (refl_sum === "") {
    note_text = "Give this memory a light outline first.";
    return;
  }

  if (refl_reason === "") refl_reason = "allow it to remain slightly unclear";
  if (refl_shift === "") refl_shift = "no need to change it immediately";

  echo_text = "This memory is allowed to keep one unclear edge.\nIt does not need to be fully explained before it can be seen.";
  note_text = "A blank space is left. Now the detail can surface by itself.";

  input_box.value("");
  last_auto_ms = millis();

  add_trace(echo_text, "");
  update_buttons();
  update_prompt();
}

function next_stage() {
  if (is_closing) return;

  if (stage === 3 && detail !== "") {
    let value = input_box.value().trim();

    if (s3_refl === "" && value === "") {
      echo_text = detail + " has been selected.\nBut it has not yet been placed back inside the concrete event.";
      note_text = "Write one concrete reflection around this detail before letting it enter the return.";
      return;
    }

    if (s3_refl === "") {
      s3_refl = value;
      input_box.value("");
      add_trace(detail + " is placed back into a concrete reflection: " + s3_refl + ".", "");
    }
  }

  if (!can_next_stage()) {
    echo_text = cannot_next_msg();
    note_text = "A key action in the current state is still needed.";
    return;
  }

  if (stage === 7) {
    handle_s7_btn();
    return;
  }

  stage++;
  gen_count = 0;
  echo_text = "";
  note_text = "";
  last_auto_ms = millis();

  if (stage === 3) enter_s3();
  if (stage === 4) enter_s4();
  if (stage === 5) enter_s5();
  if (stage === 6) enter_s6();
  if (stage === 7) enter_s7();

  update_ctrl(false);
  update_mem_params();
  update_prompt();
  update_buttons();
}

function enter_s3() {
  detail = "";
  detail_type = "";
  detail_risk = "";
  detail_reason = "";
  detail_shift = "";
  s3_refl = "";
  cands = [];

  echo_text = "A detail begins to surface by itself.";
  note_text = "These candidates are not the most important facts. They are places most likely to be returned to.";

  gen_cands();
}

function enter_s4() {
  loop_heat = 0.02;
  stop_count = 0;
  compare_heat = 0;
  s4_echo_count = 0;
  s4_start_ms = millis();
  s4_prompt_i = 0;

  view_target = 0.42;
  sys_target = 0.58;

  echo_text = "Version " + s4_ver() + "\nThe return begins to circle around " + clean_mat(detail) + ".\nThe concrete reflection grows quieter behind it.";
  note_text = "It will return by itself. You can only compare, or try to stop it.";

  add_s4_trace(
    echo_text,
    "stage 4 begins / " + clean_mat(detail || last_mat() || "that detail"),
    "initial loop version",
    1.0,
    ""
  );

  compare_a_btn.html("Look at it again");
  compare_b_btn.html("Approach from another side");
  stop_btn.html("Let it stop here");
  stop_btn.style("opacity", "1");
}

function enter_s5() {
  s5_seed = floor(random(1000000));
  s5_pause = last_echo(4) || echo_text || detail || "this version";
  s5_question = "";

  echo_text = "The automatic return grows quiet on this version.\nIt can now be held still, seen as made, and touched without being obeyed.";
  note_text = "Recognise what it is first, then let the abstract judgement become one smaller question.";

  input_box.value("");

  add_trace(echo_text, instant_record("stage5_pause", 5, echo_text));
  request_outline("stage5_pause", 5, echo_text);
}

function enter_s6() {
  s6_seed = floor(random(1000000));
  clear_piece = "";
  refl_limit = 0;

  rec_state = {
    judge: false,
    archive: false,
    material: false,
    edge: false
  };

  echo_text = "First, let two overweighted things recede:\none returning memory version,\nand one heavy judgement.\nThe room can open after that.";
  note_text = "Complete the two receding actions first, then keep the material that can still remain.";

  input_box.value("");

  add_trace(echo_text, instant_record("stage6_begin_reweighting", 6, echo_text));
  request_outline("stage6_begin_reweighting", 6, echo_text);
}

function can_next_stage() {
  if (stage === 1) return frags.length >= 1;
  if (stage === 2) return refl_sum !== "";
  if (stage === 3) return detail !== "" && (s3_refl !== "" || input_box.value().trim() !== "");

  if (stage === 4) {
    let long_enough = millis() - s4_start_ms >= s4_min_ms;
    let enough_actions = stop_count + compare_heat >= 4;
    let enough_auto = s4_echo_count >= 5;
    let enough_heat = loop_heat >= 0.8;

    return long_enough && enough_actions && enough_auto && enough_heat;
  }

  if (stage === 5) return id_type !== "" && s5_question !== "";
  if (stage === 6) return rec_state.archive && rec_state.judge;
  if (stage === 7) return true;

  return false;
}

function cannot_next_msg() {
  if (stage === 1) return "Leave a little material first. Even one word is enough.";
  if (stage === 2) return "Give this memory a very light outline first.";
  if (stage === 3) return "Choose one detail first, then place it back inside the concrete event.";
  if (stage === 4) return "The loop has not fully appeared yet. It needs to return a few more times before it can be seen.";

  if (stage === 5) {
    if (id_type === "") return "Recognise what this paused version resembles first.";
    return "Let the abstract judgement become one smaller question first.";
  }

  if (stage === 6) {
    if (!rec_state.archive || !rec_state.judge) {
      return "Let the memory reconstruction and judgement version recede first.";
    }

    return "Now you can keep the material that is still clear, or set a boundary for reflection.";
  }

  if (stage === 7) return "Now this experience can be saved, and then allowed to recede.";

  return "The current state is not complete yet.";
}

// Automatic generation
function auto_loop() {
  if (!auto_on || is_gen || mem_closed || is_closing) return;
  if (!can_auto_stage()) return;

  let now = millis();
  let interval = auto_interval();

  if (now - last_auto_ms < interval) return;

  last_auto_ms = now;
  call_backend("");
}

function can_auto_stage() {
  if (stage === 1) return true;
  if (stage === 2) return frags.length > 0 || refl_sum !== "" || mem_log.length > 0;
  if (stage === 3) return detail !== "" || mem_log.length > 0;
  if (stage === 4) return detail !== "" || mem_log.length > 0;
  if (stage === 5) return id_type !== "" || s5_pause !== "" || mem_log.length > 0;
  if (stage === 6) return rec_state.archive || rec_state.judge || s5_question !== "" || mem_log.length > 0;
  if (stage === 7) return !mem_closed && !is_closing && !s7_ready_close;

  return false;
}

function auto_interval() {
  if (stage === 1) return 5200;
  if (stage === 2) return 5600;
  if (stage === 3) return 4300;
  if (stage === 4) return int(map(loop_heat, 0, 1, 6800, 4800));
  if (stage === 5) return 7200;
  if (stage === 6) return 6800;
  if (stage === 7) return 8200;

  return 999999;
}

function fetch_timeout(url, options = {}, timeout = 15000) {
  return Promise.race([
    fetch(url, options),
    new Promise((_, reject) => setTimeout(() => reject(new Error("Request timeout")), timeout))
  ]);
}

function current_mode() {
  let modes = stage_modes[stage];

  if (modes && modes.length > 0) {
    let extra = 0;

    if (stage === 4) {
      extra = compare_heat + stop_count + floor(loop_heat * 10);
    }

    if (stage === 6) {
      if (rec_state.archive) extra += 1;
      if (rec_state.judge) extra += 2;
      if (clear_piece !== "") extra += 3;
    }

    if (stage === 7) {
      if (s7_ready_close) extra += 2;
      if (future_note !== "") extra += 3;
    }

    return modes[(gen_count + extra) % modes.length];
  }

  let index = abs(gen_count + stage * 5 + floor(loop_heat * 10)) % all_modes.length;
  return all_modes[index];
}

async function call_backend(action) {
  if (is_gen) return;

  is_gen = true;
  auto_pulse = 1.0;

  if (echo_text === "") {
    echo_text = stage === 4 ? "A new echo is approaching." : "Some memory echoes are moving quietly.";
  }

  note_text = "";
  update_buttons();

  try {
    let stage_input = build_stage_input();

    let body = {
      stage: stage,
      user_text: build_input_with_action(action),
      fragments: frags,
      keywords: keywords_from(stage_input),
      emotion: "",
      selected_detail: detail,
      selected_detail_type: detail_type,
      selected_detail_risk: detail_risk,
      selected_detail_reason: detail_reason,
      identified_type: id_type,
      reconstruction_mode: recon_mode,
      transformation_mode: current_mode(),
      generation_count: gen_count,
      loop_intensity: loop_heat,
      viewer_control: view_ctrl,
      system_control: sys_ctrl,
      reasonable_material: clear_piece,
      reflection_boundary: refl_limit,
      recovery_action: action || "",
      history: backend_history()
    };

    let response = await fetch_timeout(BACKEND_URL + "/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }, 15000);

    if (!response.ok) throw new Error("Backend error");

    let data = await response.json();
    let output = clean_front(data.output || "");
    let outline = clean_front(data.reassembled_outline || "");

    output = polish_record(output, stage);
    outline = polish_record(outline, stage);

    if (output) {
      echo_text = output;
      add_trace(echo_text, outline);
    } else {
      echo_text = fallback_gen(stage);
      add_trace(echo_text, outline);
    }

    apply_backend_params(data.processing_params);
    gen_count++;

    if (stage === 4) {
      s4_echo_count++;
      loop_heat = constrain(loop_heat + 0.055, 0, 1);
      update_s4_ctrl();
    }

    note_text = "";
  } catch (error) {
    console.error(error);

    echo_text = fallback_gen(stage);
    gen_count++;

    if (stage === 4) {
      s4_echo_count++;
      loop_heat = constrain(loop_heat + 0.055, 0, 1);
      update_s4_ctrl();
    }

    add_trace(echo_text, "");
    note_text = "";
  } finally {
    is_gen = false;
    update_buttons();
  }
}

// Outline generation
function instant_record(action, stage_num, gen_text) {
  let d = clean_mat(detail || last_mat() || "this detail");
  let question = clean_mat(s5_question || input_box.value().trim() || clear_piece || d);
  let usable = clean_mat(clear_piece || input_box.value().trim() || question || d);
  let saved = clean_mat(saved_exp || exp_sentence() || usable);
  let future = clean_mat(future_note || input_box.value().trim() || "the next step");

  if (stage_num === 5 && action === "stage5_pause") {
    return d + " is held still on the surface, one made shape among many.";
  }

  if (stage_num === 5 && action.includes("stage5_identify")) {
    return d + " is named in a quiet light before it can continue expanding.";
  }

  if (stage_num === 5 && action === "stage5_concrete_question") {
    return question + " stays as one question small enough to hold.";
  }

  if (stage_num === 6 && action === "stage6_begin_reweighting") {
    return "The record begins to soften the weight of " + d + ".";
  }

  if (stage_num === 6 && action === "archive_memory_reconstruction") {
    return "One returning version around " + d + " drifts toward the background.";
  }

  if (stage_num === 6 && action === "rewrite_judgement") {
    return "The judgement around " + d + " loosens from the whole self.";
  }

  if (stage_num === 6 && action === "keep_material") {
    return usable + " is kept as a clear piece with a softer edge.";
  }

  if (stage_num === 6 && action === "set_boundary") {
    return "Reflection around " + d + " is given a soft edge; the loop has less room.";
  }

  if (stage_num === 7 && action === "stage7_low_weight_archive") {
    return saved + " is prepared as quiet background experience.";
  }

  if (stage_num === 7 && action === "save_experience") {
    return saved + " is saved as experience, not as a loop to continue.";
  }

  if (stage_num === 7 && action === "let_memory_recede") {
    return saved + " drifts into the background; " + future + " becomes reachable.";
  }

  return "";
}

function update_latest_outline(stage_num, gen_text, outline) {
  let clean_outline = clean_front(outline || "");
  if (clean_outline === "") return;

  clean_outline = polish_record(clean_outline, stage_num);

  let clean_gen = clean_front(gen_text || "");

  for (let i = mem_log.length - 1; i >= 0; i--) {
    if (mem_log[i].stage !== stage_num) continue;

    let existing = clean_front(mem_log[i].system_output || "");

    if (
      existing === clean_gen ||
      clean_gen === "" ||
      existing.includes(clean_gen.substring(0, 24)) ||
      clean_gen.includes(existing.substring(0, 24))
    ) {
      mem_log[i].outline_record = clean_outline;
      mem_log[i].seed = floor(random(1000000)) + frameCount;
      mem_log[i].timestamp = millis();
      return;
    }
  }

  add_trace_for_stage(stage_num, gen_text, clean_outline);
}

async function request_outline(action = "", fixed_stage = null, fixed_text = "") {
  if (is_outline_req) return;

  is_outline_req = true;

  let captured_stage = fixed_stage || stage;
  let captured_text = fixed_text || echo_text;
  let captured_input = build_stage_input();
  let captured_user_text = build_input_with_action(action);
  let captured_mode = current_mode();

  let instant = instant_record(action, captured_stage, captured_text);

  if (instant !== "") {
    update_latest_outline(captured_stage, captured_text, instant);
  }

  try {
    let body = {
      stage: captured_stage,
      user_text: captured_user_text,
      fragments: frags,
      keywords: keywords_from(captured_input),
      emotion: "",
      selected_detail: detail,
      selected_detail_type: detail_type,
      selected_detail_risk: detail_risk,
      selected_detail_reason: detail_reason,
      identified_type: id_type,
      reconstruction_mode: recon_mode,
      transformation_mode: captured_mode,
      generation_count: gen_count,
      loop_intensity: loop_heat,
      viewer_control: view_ctrl,
      system_control: sys_ctrl,
      reasonable_material: clear_piece,
      reflection_boundary: refl_limit,
      recovery_action: action || "",
      history: backend_history()
    };

    let response = await fetch_timeout(BACKEND_URL + "/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }, 15000);

    if (!response.ok) throw new Error("Backend outline error");

    let data = await response.json();
    let outline = clean_front(data.reassembled_outline || "");
    let output = clean_front(data.output || "");

    outline = polish_record(outline, captured_stage);
    output = polish_record(output, captured_stage);

    if (outline !== "") {
      update_latest_outline(captured_stage, output || captured_text, outline);
      gen_count++;
    }
  } catch (error) {
    console.error(error);
  } finally {
    is_outline_req = false;
  }
}

function build_input_with_action(action) {
  let base = build_stage_input();

  if (!action) return base;

  if (action === "stage4_compare_A") {
    return base + ". Current action: choose version A / approach the original echo.";
  }

  if (action === "stage4_compare_B") {
    return base + ". Current action: choose version B / approach another echo.";
  }

  if (action === "stage4_try_stop") {
    return base + ". Current action: try to stop / stop failed.";
  }

  if (action === "stage5_pause") {
    return base + ". Current action: pause the automatic return and hold the version still.";
  }

  if (action.includes("stage5_identify")) {
    return base + ". Current action: recognise the paused version as " + action.replace("stage5_identify_", "") + ".";
  }

  if (action === "stage5_concrete_question") {
    return base + ". Current action: rewrite the abstract judgement as one smaller concrete question.";
  }

  if (action === "stage6_begin_reweighting") {
    return base + ". Current action: begin reweighting the memory reconstruction and judgement version.";
  }

  if (action === "rewrite_judgement") {
    return base + ". Current action: let the enlarged judgement recede.";
  }

  if (action === "archive_memory_reconstruction") {
    return base + ". Current action: move one memory reconstruction into the background.";
  }

  if (action === "keep_material") {
    return base + ". Current action: keep one clear usable piece without letting it become proof.";
  }

  if (action === "set_boundary") {
    return base + ". Current action: give reflection a boundary so the loop has less room.";
  }

  if (action === "stage7_low_weight_archive") {
    return base + ". Current action: archive the memory as a low-weight experience.";
  }

  if (action === "save_experience") {
    return base + ". Current action: save this experience without asking it to continue.";
  }

  if (action === "let_memory_recede") {
    return base + ". Current action: let the saved memory move into the background.";
  }

  return base + ". Current action: " + action + ".";
}

// Backend data
function clean_front(value) {
  if (!value) return "";

  let text = String(value);

  text = text.replace(/<think>[\s\S]*?<\/think>/g, "");
  text = text.replace(/<think>[\s\S]*/g, "");
  text = text.replace(/[\s\S]*<\/think>/g, "");

  text = text.replace(/<\|im_end\|>/g, "");
  text = text.replace(/<\|endoftext\|>/g, "");
  text = text.replace(/<\|im_start\|>/g, "");

  let bad_lines = [
    "system",
    "assistant",
    "user",
    "the user asks",
    "i need",
    "first",
    "next",
    "according to the user",
    "according to the requirements",
    "please only output",
    "please generate",
    "do not output",
    "material:",
    "available material:",
    "current state:",
    "tone:",
    "focus:",
    "direction:",
    "content direction:",
    "transformation plan",
    "operation:",
    "visible material:",
    "background material:",
    "hidden/background material:",
    "pressure material:",
    "pressure/judgement material:",
    "source relation:",
    "sentence shape:",
    "distortion:",
    "material use:"
  ];

  let lines = text
    .split("\n")
    .map(line => line.trim())
    .filter(line => line.length > 0);

  lines = lines.filter(line => {
    let lower = line.toLowerCase();

    for (let bad of bad_lines) {
      if (lower.includes(bad.toLowerCase())) return false;
    }

    return true;
  });

  return lines.slice(0, 6).join("\n").trim();
}

function build_stage_input() {
  if (stage === 1) {
    if (frags.length > 0) return frags.join(" / ");
    return last_mat() || "some material that has not yet been spoken";
  }

  if (stage === 2) {
    return build_refl_text() || last_mat() || frags.join(" / ") || "these materials";
  }

  if (stage === 3) {
    return [
      "Original material: " + (frags.join(" / ") || "none"),
      "Brief outline: " + (refl_sum || "none"),
      "Possible reason: " + (refl_reason || "none"),
      "Possible adjustment: " + (refl_shift || "none"),
      "Selected detail: " + (detail || "an unclear detail"),
      "Selected detail type: " + (detail_type || "none"),
      "Selected detail risk: " + (detail_risk || "none"),
      "Selected detail reason: " + (detail_reason || "none"),
      "Viewer reflection: " + (s3_refl || input_box.value().trim() || "none")
    ].join(". ");
  }

  if (stage === 4) {
    return [
      "Original material: " + (frags.join(" / ") || "none"),
      "Brief outline: " + (refl_sum || "none"),
      "Possible reason: " + (refl_reason || "none"),
      "Possible adjustment: " + (refl_shift || "none"),
      "Repeatedly returned detail: " + (detail || last_mat() || "that detail"),
      "Detail type: " + detail_type,
      "Detail risk: " + detail_risk,
      "Shift direction: " + detail_shift,
      "Previous concrete reflection: " + (s3_refl || "none"),
      "Existing echoes: " + recent_echoes_backend(4, 4)
    ].join(". ");
  }

  if (stage === 5) {
    return [
      "Original material: " + (frags.join(" / ") || "none"),
      "Brief outline: " + (refl_sum || "none"),
      "Possible reason: " + (refl_reason || "none"),
      "Possible adjustment: " + (refl_shift || "none"),
      "Current paused version: " + s5_pause,
      "Identified type: " + (id_type || "unidentified"),
      "Concrete question: " + (s5_question || input_box.value().trim() || "not rewritten")
    ].join(". ");
  }

  if (stage === 6) {
    return [
      "Original material: " + (frags.join(" / ") || "none"),
      "Brief outline: " + (refl_sum || "none"),
      "Possible reason: " + (refl_reason || "none"),
      "Possible adjustment: " + (refl_shift || "none"),
      "Concrete question: " + (s5_question || "none"),
      "Still usable material: " + (clear_piece || input_box.value().trim() || "not arranged"),
      "Memory reconstruction receded: " + (rec_state.archive ? "yes" : "no"),
      "Judgement version receded: " + (rec_state.judge ? "yes" : "no"),
      "Reflection boundary: " + (refl_limit || 0)
    ].join(". ");
  }

  if (stage === 7) {
    return [
      "Original material: " + (frags.join(" / ") || "none"),
      "Brief outline: " + (refl_sum || "none"),
      "Possible reason: " + (refl_reason || "none"),
      "Possible adjustment: " + (refl_shift || "none"),
      "Concrete question: " + (s5_question || "none"),
      "Still usable material: " + (clear_piece || "none"),
      "Saved experience: " + (saved_exp || "none"),
      "Future direction: " + (input_box.value().trim() || future_note || saved_exp || "next step")
    ].join(". ");
  }

  return input_box.value().trim();
}

function recent_echoes_backend(stage_num, max_count = 4) {
  let outputs = [];

  for (let i = mem_log.length - 1; i >= 0; i--) {
    if (mem_log[i].stage === stage_num && mem_log[i].system_output) {
      outputs.push(clean_front(mem_log[i].system_output));
    }

    if (outputs.length >= max_count) break;
  }

  return outputs.reverse().join(" / ");
}

function last_mat() {
  if (s5_question !== "") return s5_question;
  if (clear_piece !== "") return clear_piece;
  if (saved_exp !== "") return saved_exp;
  if (detail !== "") return detail;
  if (refl_sum !== "") return refl_sum;
  if (frags.length > 0) return frags.join(" / ");

  for (let i = mem_log.length - 1; i >= 0; i--) {
    let item = mem_log[i];

    if (item.viewer_material && item.viewer_material.trim() !== "") return item.viewer_material;
    if (item.system_output && item.system_output.trim() !== "") return item.system_output;
    if (item.selected_detail && item.selected_detail.trim() !== "") return item.selected_detail;
  }

  return "";
}

function build_refl_text() {
  let lines = [];

  if (frags.length > 0) lines.push("Original material: " + frags.join(" / "));
  if (refl_sum !== "") lines.push("Brief outline: " + refl_sum);
  if (refl_reason !== "") lines.push("Possible reason: " + refl_reason);
  if (refl_shift !== "") lines.push("Possible adjustment: " + refl_shift);

  return lines.join(". ");
}

function backend_history() {
  return mem_log.map(item => {
    return {
      stage: item.stage || 1,
      viewer_material: item.viewer_material || "",
      system_output: item.system_output || "",
      selected_detail: item.selected_detail || "",
      memory_type: item.memory_type || "",
      loop_intensity: item.loop_intensity || 0,
      viewer_control: item.viewer_control || 1.0,
      system_control: item.system_control || 0.0
    };
  });
}

// Similarity filtering
function norm_compare(value) {
  if (!value) return "";

  return String(value)
    .replace(/Version\s*\d+/gi, "")
    .replace(/Stop Attempt\s*\d+\s*\/\s*failed\s*\//gi, "")
    .replace(/[“”"'\s，。！？；：,.!?;:、\/\\\-\n\r]/g, "")
    .replace(/thispart|thisdetail|thisversion|thismemory|thatevent|thatreason|thatecho|theoriginalecho|anotherecho/gi, "")
    .replace(/again|re|still|only|slowly|gently|already|continue|one|a|an|the/gi, "")
    .trim()
    .toLowerCase();
}

function text_sim(a, b) {
  let text_a = norm_compare(a);
  let text_b = norm_compare(b);

  if (text_a.length < 6 || text_b.length < 6) return 0;

  let short_a = text_a.substring(0, 24);
  let short_b = text_b.substring(0, 24);

  if (short_a === short_b) return 1;
  if (text_a.includes(text_b) || text_b.includes(text_a)) return 0.95;

  let chars_a = new Set(text_a.split(""));
  let chars_b = new Set(text_b.split(""));

  let same = 0;

  for (let ch of chars_a) {
    if (chars_b.has(ch)) same++;
  }

  let total = new Set([...chars_a, ...chars_b]).size;

  if (total === 0) return 0;

  return same / total;
}

function too_similar(value) {
  let current = norm_compare(value);

  if (current.length < 6) return false;

  let recent = mem_log.slice(-10);

  for (let item of recent) {
    let old_text = item.system_output || item.viewer_material || "";
    let score = text_sim(current, old_text);

    if (score >= 0.82) return true;
  }

  return false;
}

function mutate_s4_echo(value) {
  return local_loop_text();
}

// Memory log
function add_trace(text, outline = "") {
  add_trace_for_stage(stage, text, outline);
}

function add_trace_for_stage(stage_num, text, outline = "") {
  let clean_echo = clean_front(text) || text;
  let clean_outline = clean_front(outline || "");

  clean_echo = polish_record(clean_echo, stage_num);
  clean_outline = polish_record(clean_outline, stage_num);

  if (too_similar(clean_echo) && clean_outline === "") {
    if (stage_num === 4) clean_echo = mutate_s4_echo(clean_echo);
    else return;
  }

  mem_log.push({
    stage: stage_num,
    viewer_material: current_view_mat(),
    system_output: clean_echo,
    outline_record: clean_outline,
    selected_detail: detail,
    selected_detail_type: detail_type,
    selected_detail_risk: detail_risk,
    memory_type: mat_type_by_stage(stage_num),
    loop_intensity: loop_heat,
    viewer_control: view_ctrl,
    system_control: sys_ctrl,
    archived: false,
    weight: 1.0,
    seed: floor(random(1000000)) + frameCount + mem_log.length * 37,
    timestamp: millis()
  });

  push_echo_ghost(clean_echo);

  if (mem_log.length > 60) mem_log.shift();
}

function add_s4_trace(text, viewer_text, mem_type, weight = 1.0, outline = "") {
  let clean_echo = clean_front(text) || text;
  let clean_outline = clean_front(outline || "");

  clean_echo = polish_record(clean_echo, 4);
  clean_outline = polish_record(clean_outline, 4);

  mem_log.push({
    stage: stage,
    viewer_material: viewer_text || current_view_mat(),
    system_output: clean_echo,
    outline_record: clean_outline,
    selected_detail: detail,
    selected_detail_type: detail_type,
    selected_detail_risk: detail_risk,
    memory_type: mem_type || "return trace",
    loop_intensity: loop_heat,
    viewer_control: view_ctrl,
    system_control: sys_ctrl,
    archived: false,
    weight: weight,
    seed: floor(random(1000000)),
    timestamp: millis()
  });

  push_echo_ghost(clean_echo);

  if (mem_log.length > 60) mem_log.shift();
}

function current_view_mat() {
  if (stage === 1) {
    return frags.join(" / ") || input_box.value().trim() || last_mat();
  }

  if (stage === 2) {
    return [
      frags.join(" / "),
      refl_sum,
      refl_reason,
      refl_shift
    ].filter(x => x && x.trim() !== "").join(" / ") || input_box.value().trim() || last_mat();
  }

  if (stage === 3) {
    return [
      detail,
      detail_type,
      detail_risk,
      detail_reason,
      s3_refl || input_box.value().trim(),
      refl_sum,
      refl_reason,
      refl_shift
    ].filter(x => x && x.trim() !== "").join(" / ");
  }

  if (stage === 4) {
    return [
      detail,
      detail_type,
      detail_risk,
      detail_shift,
      s3_refl,
      refl_sum,
      refl_reason,
      refl_shift,
      frags.join(" / ")
    ].filter(x => x && x.trim() !== "").join(" / ");
  }

  if (stage === 5) {
    return s5_question || s5_pause || "current paused version";
  }

  if (stage === 6) {
    return input_box.value().trim() || clear_piece || s5_question || last_echo(4) || "abstract judgement";
  }

  if (stage === 7) {
    return input_box.value().trim() || saved_exp || clear_piece || "ready to exit the current loop";
  }

  return input_box.value().trim();
}

function stage_mat_type() {
  return mat_type_by_stage(stage);
}

function mat_type_by_stage(stage_num) {
  if (stage_num === 1) return "conscious material";
  if (stage_num === 2) return "initial reflection";
  if (stage_num === 3) return "candidate detail";
  if (stage_num === 4) return "reasoning version";
  if (stage_num === 5) return s5_question === "" ? "paused version" : "concrete question";
  if (stage_num === 6) return "redistributed weight";
  if (stage_num === 7) return "low-weight experience";

  return "memory material";
}

// Echo ghosts
function push_echo_ghost(value) {
  let clean_text = clean_front(value) || value;
  clean_text = polish_record(clean_text, stage);

  if (!clean_text || clean_text.trim() === "") return;

  let max_ghosts = stage === 4 ? 22 : 12;
  let weight = 1.0;

  if (stage === 5) weight = 0.48;
  if (stage === 6) weight = 0.50;
  if (stage === 7 || mem_closed) weight = 0.30;
  if (is_closing) weight = 0.08;

  echo_ghosts.push({
    text: clean_text,
    stage: stage,
    x_offset: random(-18, 18),
    y_offset: random(-10, 16),
    drift: random(-0.35, 0.35),
    alpha: stage === 4 ? 145 : 120,
    size: stage === 4 ? random(11, 15) : random(9, 12),
    weight: weight,
    born: millis()
  });

  if (echo_ghosts.length > max_ghosts) echo_ghosts.shift();
}

function update_echo_ghosts() {
  for (let i = 0; i < echo_ghosts.length; i++) {
    let g = echo_ghosts[i];

    g.x_offset += g.drift;

    if (stage === 5) {
      g.alpha *= 0.988;
      g.size *= 0.999;
      g.weight = max(0.24, g.weight * 0.995);
    }

    if (stage === 6) {
      g.alpha *= 0.986;
      g.size *= 0.998;
      g.weight = max(0.26, g.weight * 0.995);
    }

    if (stage === 7 || mem_closed) {
      g.alpha *= 0.972;
      g.size *= 0.993;
      g.weight = max(0.12, g.weight * 0.988);
      g.x_offset += 0.25;
    }

    if (is_closing) {
      g.alpha *= 0.93;
      g.size *= 0.992;
      g.weight = max(0.015, g.weight * 0.93);
      g.x_offset += 0.8 + close_p * 1.8;
      g.y_offset += 0.25 + close_p * 0.65;
    }
  }

  echo_ghosts = echo_ghosts.filter(g => g.alpha > 4 && g.size > 5);
}

// Stage 4 loop
function update_s4_ctrl() {
  if (stage !== 4) return;

  let action_heat = compare_heat * 0.05 + stop_count * 0.062;
  let auto_heat = s4_echo_count * 0.025;
  let total_heat = constrain(loop_heat * 0.26 + action_heat + auto_heat, 0, 1);

  let sys_t = lerp(0.54, 0.76, total_heat);
  let view_t = 1 - sys_t;

  view_target = view_t;
  sys_target = sys_t;

  mem_params.amplification = min(1, 0.45 + loop_heat * 0.5);
  mem_params.omission = min(1, 0.35 + loop_heat * 0.55);
  mem_params.self_judgement = min(1, 0.25 + loop_heat * 0.65);
  mem_params.repetition = min(1, 0.4 + loop_heat * 0.6);
  mem_params.attention_scope = max(0.05, 0.7 - loop_heat * 0.62);
}

function instant_s4_echo(action_type) {
  let version = s4_ver();

  let d = clean_mat(detail || last_mat() || "this part");
  let summary = clean_mat(refl_sum || frags.join(" / ") || "the event");
  let reason = clean_mat(refl_reason || "the possible cause");
  let shift = clean_mat(refl_shift || "the part that could have been adjusted");
  let s3 = clean_mat(s3_refl || "the previous reflection");

  let level = "early";
  if (loop_heat >= 0.38 && loop_heat < 0.72) level = "middle";
  if (loop_heat >= 0.72) level = "late";

  if (action_type === "compare_a") {
    return instant_s4_a(version, d, summary, reason, shift, s3, level);
  }

  if (action_type === "compare_b") {
    return instant_s4_b(version, d, summary, reason, shift, s3, level);
  }

  if (action_type === "try_stop") {
    return instant_s4_stop(version, d, summary, reason, shift, s3, level);
  }

  return local_loop_text();
}

function instant_s4_a(version, detail_text, summary, reason, shift, s3, level) {
  let early = [
    "Version " + version + "\nThe original echo is touched again.\n" + detail_text + " seems closer to " + summary + ",\nbut the event still does not rest.",
    "Version " + version + "\nThe same wording is approached once more.\n" + detail_text + " stays near " + reason + ",\nas if one clearer shape could finally hold it.",
    "Version " + version + "\nThis version returns to the first shape.\n" + s3 + " is still there,\nbut " + detail_text + " begins to pull it inward.",
    "Version " + version + "\nThe original echo sounds almost gentle.\nThen " + detail_text + " grows brighter,\nand the rest of the event lowers its voice."
  ];

  let middle = [
    "Version " + version + "\nThe original echo is no longer only remembered.\nIt is measured again through " + detail_text + ",\nand the measurement begins to feel personal.",
    "Version " + version + "\nThis version keeps the older shape.\n" + summary + " becomes narrower,\nleaving " + detail_text + " to carry more than it should.",
    "Version " + version + "\nThe thought returns to the first echo.\nIt does not find an answer.\nIt only finds " + detail_text + " waiting in the same place.",
    "Version " + version + "\nThe original echo seems more accurate for a moment.\nThen " + shift + " turns into another unfinished demand."
  ];

  let late = [
    "Version " + version + "\nThe original echo has become evidence.\n" + detail_text + " no longer feels local.\nIt begins to speak as if it knows who I am.",
    "Version " + version + "\nThe first version is checked again.\nNot because it helps,\nbut because " + detail_text + " has become difficult to leave.",
    "Version " + version + "\nThe event is almost gone.\nThe original echo keeps only " + detail_text + ",\nthen asks why this keeps happening to me.",
    "Version " + version + "\nThe older wording returns with more weight.\n" + reason + " becomes less like a cause,\nand more like a judgement waiting to be confirmed."
  ];

  if (level === "early") return random(early);
  if (level === "middle") return random(middle);

  return random(late);
}

function instant_s4_b(version, detail_text, summary, reason, shift, s3, level) {
  let early = [
    "Version " + version + "\nAnother echo approaches from the side.\n" + detail_text + " is rearranged,\nbut the same unfinished place remains warm.",
    "Version " + version + "\nThis version changes the angle.\n" + reason + " moves closer to " + detail_text + ",\nas if the cause were still hidden underneath.",
    "Version " + version + "\nThe memory tries another route.\nIt leaves " + summary + " slightly altered,\nbut returns to the same small pressure.",
    "Version " + version + "\nAnother echo appears softer at first.\nThen " + shift + " becomes something that should already have been done."
  ];

  let middle = [
    "Version " + version + "\nThe second echo does not replace the first.\nIt stands beside it,\nand comparison itself becomes harder to stop.",
    "Version " + version + "\nAnother angle makes " + detail_text + " look newly important.\nThe difference is small,\nbut the need to compare grows larger.",
    "Version " + version + "\nThe memory changes its surface.\nUnderneath, " + reason + " and " + detail_text + " keep returning to the same centre.",
    "Version " + version + "\nThis version seems like progress.\nThen it becomes another version to check,\nanother place where the self is measured."
  ];

  let late = [
    "Version " + version + "\nAnother echo is not another exit.\nIt only gives " + detail_text + " a different voice,\nand the voice begins to sound like judgement.",
    "Version " + version + "\nThe second version becomes sharper than the first.\n" + summary + " disappears behind it,\nleaving mostly " + detail_text + " and blame.",
    "Version " + version + "\nThe thought turns from another side.\nEvery side reaches the same point:\n" + detail_text + " as proof that something is wrong with me.",
    "Version " + version + "\nAnother echo joins the loop.\nNow there are more versions,\nbut less room to move."
  ];

  if (level === "early") return random(early);
  if (level === "middle") return random(middle);

  return random(late);
}

function instant_s4_stop(version, detail_text, summary, reason, shift, s3, level) {
  let early = [
    "Version " + version + "\nThe stop is attempted.\nFor one second, " + detail_text + " becomes quiet.\nThen the quiet itself becomes another place to return.",
    "Version " + version + "\nIt tries to stop before " + summary + " closes.\nBut " + reason + " is still unfinished,\nso the thought comes back to check it again.",
    "Version " + version + "\nThe loop is asked to pause.\nIt pauses just long enough\nfor " + detail_text + " to appear more clearly.",
    "Version " + version + "\nStopping leaves a mark.\nThe mark is remembered,\nand the memory uses it as another entrance."
  ];

  let middle = [
    "Version " + version + "\nThe failed stop is added to the memory.\nNow even the wish to leave\nbecomes part of what keeps returning.",
    "Version " + version + "\nStopping does not open an exit.\nIt only makes " + detail_text + " feel more unresolved,\nmore in need of one final check.",
    "Version " + version + "\nThe pause becomes evidence.\nIf it cannot stop,\nthen maybe " + detail_text + " matters more than it should.",
    "Version " + version + "\nThe attempt to stop folds back into the loop.\n" + shift + " becomes a demand,\nand the demand begins again."
  ];

  let late = [
    "Version " + version + "\nThe stop has failed enough times to become part of the story.\nIt no longer sounds like stopping.\nIt sounds like I am the kind of person who cannot leave it.",
    "Version " + version + "\nThe loop keeps the failed stop.\nIt places it beside " + detail_text + ",\nthen turns both into a judgement about me.",
    "Version " + version + "\nEven stopping is now remembered as failure.\n" + reason + " darkens,\nand the memory says: this is what I always do.",
    "Version " + version + "\nThe exit is touched, then lost.\nWhat remains is " + detail_text + ",\nrepeated until it feels like identity."
  ];

  if (level === "early") return random(early);
  if (level === "middle") return random(middle);

  return random(late);
}

function choose_compare(option) {
  if (stage !== 4) return;

  next_s4_prompt();

  compare_heat++;
  s4_echo_count++;

  loop_heat = min(1, loop_heat + 0.105);
  update_s4_ctrl();

  let action_type = option === "A" ? "compare_a" : "compare_b";

  echo_text = instant_s4_echo(action_type);
  auto_pulse = 1.0;
  last_auto_ms = millis();

  add_s4_trace(
    echo_text,
    option === "A"
      ? "approach the original echo / " + clean_mat(detail || last_mat() || "that detail")
      : "approach another echo / " + clean_mat(detail || last_mat() || "that detail"),
    option === "A" ? "original echo comparison" : "side echo comparison",
    1.0,
    ""
  );

  if (compare_heat <= 1) {
    note_text = "The comparison is recorded. It does not close the loop.";
  } else if (compare_heat <= 3) {
    note_text = "The versions begin to press against each other. The need to compare becomes stronger.";
  } else {
    note_text = "Comparison no longer helps understanding. It keeps the material active.";
  }

  if (can_next_stage()) {
    note_text = "The loop has become visible enough. It can now be paused and viewed.";
  }

  update_buttons();
}

function try_stop() {
  if (stage !== 4) return;

  next_s4_prompt();

  stop_count++;
  s4_echo_count++;

  if (stop_count >= 2) {
    stop_btn.style("opacity", "0.55");
  }

  loop_heat = min(1, loop_heat + 0.12);
  update_s4_ctrl();

  echo_text = instant_s4_echo("try_stop");
  auto_pulse = 1.0;
  last_auto_ms = millis();

  add_s4_trace(
    echo_text,
    "try to stop / " + clean_mat(detail || last_mat() || "that detail"),
    "failed stop version",
    1.0,
    ""
  );

  if (stop_count === 1) {
    note_text = "The stop is attempted. The attempt itself becomes part of the loop.";
  } else if (stop_count === 2) {
    note_text = "Stopping no longer feels outside the loop. It is also being remembered.";
  } else {
    note_text = "The failed stop has become another version.";
  }

  if (can_next_stage()) {
    note_text = "The loop has become visible enough. It can now be paused and viewed.";
  }

  update_buttons();
}

// Detail candidates
async function gen_cands() {
  if (stage !== 3) return;

  echo_text = "Several places begin to glow a little more than the rest.";
  note_text = "Candidates will appear as buttons. They are not factual conclusions, only possible fixation points.";

  let source = build_refl_text() || frags.join(" / ").trim() || last_mat();

  if (source === "") {
    cands = cands_from_frags();
    update_buttons();
    return;
  }

  try {
    let response = await fetch_timeout(BACKEND_URL + "/analyze_detail_candidates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: source, fragments: frags, history: backend_history() })
    }, 15000);

    if (!response.ok) throw new Error("Candidate backend error");

    let data = await response.json();
    cands = data.candidates || [];
  } catch (error) {
    console.error(error);
    cands = extract_cands_local(source);
  }

  if (cands.length === 0) cands = cands_from_frags();

  cands = cands.slice(0, 3);

  echo_text = "Several places have been filtered out.\nThey come from your material, and may be the places most easily returned to.";
  note_text = "Choose one detail. After choosing, write one concrete reflection around it.";

  update_buttons();
}

function cands_from_frags() {
  let candidates = [];
  let source = frags.length > 0 ? frags : [last_mat() || "unfinished part"];

  for (let i = 0; i < source.length; i++) {
    let text = clean_cand(source[i]);
    if (text.length < 1) continue;

    let type = guess_detail(text);

    candidates.push({
      text: text,
      type: type,
      risk: risk_by_type(type),
      reason: reason_by_type(type),
      shift_direction: shift_by_type(type)
    });
  }

  while (candidates.length < 3) {
    if (refl_sum !== "") {
      candidates.push({
        text: short_text(refl_sum, 16),
        type: "event detail",
        risk: "low stickiness",
        reason: "It comes from the initial event version arranged by the viewer.",
        shift_direction: "event → detail"
      });
    } else {
      candidates.push({
        text: "unfinished part",
        type: "unfinished part",
        risk: "medium stickiness",
        reason: "An unfinished part can easily call explanation back.",
        shift_direction: "unfinished → continued questioning"
      });
    }
  }

  candidates.sort((a, b) => {
    let risk_diff = risk_score(b.risk) - risk_score(a.risk);
    if (risk_diff !== 0) return risk_diff;

    return b.text.length - a.text.length;
  });

  return candidates.slice(0, 3);
}

function extract_cands_local(input) {
  let text = input || "";
  let candidates = [];

  let rules = [
    {
      type: "self-judgement",
      risk: "high stickiness",
      reason: "It has already turned the event into a judgement about the self.",
      regexes: [
        /I.{0,20}(bad|not good enough|failed|wrong|useless|a failure|not capable|terrible)/gi,
        /I always.{0,24}(feel|think).{0,24}(bad|not good enough|failed|wrong|useless|terrible)/gi,
        /is it.{0,20}(me|my fault).{0,20}(not good enough|wrong|bad|failed)/gi
      ]
    },
    {
      type: "other's response",
      risk: "medium stickiness",
      reason: "Another person's silence or response can easily be completed into self-explanation.",
      regexes: [
        /(teacher|friend|classmate|someone|he|she|they).{0,24}(said nothing|did not respond|no reply|silent|looked at me|cold tone|cold reply)/gi,
        /(no response|no reply|silence|cold tone|look).{0,24}/gi
      ]
    },
    {
      type: "event detail",
      risk: "low stickiness",
      reason: "It still remains at the level of a concrete event.",
      regexes: [
        /(late|forgot|mistake|wrong|missed|unfinished|not finished|too late|deadline).{0,24}/gi,
        /.{0,16}(homework|submission|presentation|reply|deadline|appointment|prompt|dataset|document).{0,16}/gi
      ]
    },
    {
      type: "pause / blank",
      risk: "medium stickiness",
      reason: "A blank space has no clear answer, so it can be repeatedly questioned.",
      regexes: [
        /(pause|stuck|unfinished sentence|blank|hesitation|interrupted).{0,24}/gi,
        /.{0,16}(not explained|not clear|did not get to say).{0,16}/gi
      ]
    },
    {
      type: "error / mistake",
      risk: "high stickiness",
      reason: "A local mistake can easily expand into a total negation.",
      regexes: [
        /.{0,16}(error|mistake|failed|messed up|not handled well|not accurate|gap).{0,20}/gi
      ]
    },
    {
      type: "sensory residue",
      risk: "low stickiness",
      reason: "It remains closer to a sensory fragment, before fixed judgement forms.",
      regexes: [
        /.{0,16}(sound|light|air|cold|heartbeat|numb|tight|image|look|tone|screen|room).{0,16}/gi
      ]
    }
  ];

  for (let rule of rules) {
    for (let regex of rule.regexes) {
      let matches = text.match(regex);
      if (!matches) continue;

      for (let match of matches) {
        let cleaned = clean_cand(match);

        if (cleaned.length >= 2 && !cand_exists(candidates, cleaned)) {
          candidates.push({
            text: cleaned,
            type: rule.type,
            risk: rule.risk,
            reason: rule.reason,
            shift_direction: shift_by_type(rule.type)
          });
        }
      }
    }
  }

  let fallback_words = detail_words(text);

  for (let word of fallback_words) {
    if (!cand_exists(candidates, word)) {
      let type = guess_detail(word);

      candidates.push({
        text: word,
        type: type,
        risk: risk_by_type(type),
        reason: reason_by_type(type),
        shift_direction: shift_by_type(type)
      });
    }
  }

  candidates.sort((a, b) => {
    let risk_diff = risk_score(b.risk) - risk_score(a.risk);
    if (risk_diff !== 0) return risk_diff;

    return b.text.length - a.text.length;
  });

  return candidates.slice(0, 3);
}

function clean_cand(input) {
  let text = input || "";

  text = text.replace(/[.,!?;:]/g, "");
  text = text.replace(/\s+/g, " ");
  text = text.replace(/^(then|but|because|so|just|later|at that time)\s+/i, "");

  if (text.length > 22) text = text.substring(0, 22);

  return text.trim();
}

function detail_words(input) {
  let cleaned = input.replace(/[.,!?;:]/g, " ");
  let parts = cleaned.split(/[\s、/]+/).filter(word => word.trim().length >= 2);

  let stop_words = [
    "just",
    "then",
    "but",
    "because",
    "so",
    "feel",
    "felt",
    "always",
    "one",
    "this",
    "that",
    "myself",
    "what",
    "when",
    "maybe",
    "already",
    "still",
    "no",
    "not",
    "can",
    "need",
    "the",
    "and",
    "for",
    "with",
    "from",
    "into",
    "about",
    "there",
    "here",
    "none",
    "yes"
  ];

  let results = [];

  for (let word of parts) {
    word = word.trim();

    if (stop_words.includes(word.toLowerCase())) continue;
    if (word.length > 16) word = word.substring(0, 16);
    if (!results.includes(word)) results.push(word);
    if (results.length >= 5) break;
  }

  return results;
}

function cand_exists(candidates, text) {
  return candidates.some(item => item.text === text);
}

function guess_detail(word) {
  let lower = word.toLowerCase();

  if (lower.includes("i") && (lower.includes("bad") || lower.includes("not good") || lower.includes("failed") || lower.includes("wrong") || lower.includes("terrible"))) {
    return "self-judgement";
  }

  if (lower.includes("said") || lower.includes("reply") || lower.includes("teacher") || lower.includes("someone") || lower.includes("friend")) {
    return "other's response";
  }

  if (lower.includes("pause") || lower.includes("stuck") || lower.includes("silent") || lower.includes("blank")) {
    return "pause / blank";
  }

  if (lower.includes("mistake") || lower.includes("failed") || lower.includes("problem") || lower.includes("error")) {
    return "error / mistake";
  }

  if (lower.includes("late") || lower.includes("forgot") || lower.includes("submit") || lower.includes("deadline") || lower.includes("prompt") || lower.includes("dataset")) {
    return "event detail";
  }

  if (lower.includes("sound") || lower.includes("look") || lower.includes("tone") || lower.includes("image") || lower.includes("light") || lower.includes("screen")) {
    return "sensory residue";
  }

  return "detail";
}

function risk_by_type(type) {
  if (type === "self-judgement") return "high stickiness";
  if (type === "error / mistake") return "high stickiness";
  if (type === "other's response") return "medium stickiness";
  if (type === "pause / blank") return "medium stickiness";
  if (type === "unfinished part") return "medium stickiness";

  return "low stickiness";
}

function reason_by_type(type) {
  if (type === "self-judgement") return "It has already shifted from event into identity judgement.";
  if (type === "error / mistake") return "A local mistake can easily expand into a total negation.";
  if (type === "other's response") return "Another person's response can easily be completed into self-explanation.";
  if (type === "pause / blank") return "A blank space can easily be questioned repeatedly.";
  if (type === "unfinished part") return "An unfinished part can easily call explanation back.";
  if (type === "sensory residue") return "It still remains close to the sensory level.";

  return "It may become a place where attention stays.";
}

function shift_by_type(type) {
  if (type === "self-judgement") return "event → identity judgement";
  if (type === "error / mistake") return "local mistake → total negation";
  if (type === "other's response") return "other's response → self-explanation";
  if (type === "pause / blank") return "blank space → over-completion";
  if (type === "unfinished part") return "unfinished → continued questioning";
  if (type === "sensory residue") return "sensory residue → emotional recall";
  if (type === "event detail") return "event detail → repeated checking";

  return "detail → whole";
}

function risk_score(risk) {
  if (risk === "high stickiness") return 3;
  if (risk === "medium stickiness") return 2;

  return 1;
}

function choose_cand(index) {
  if (stage !== 3) return;
  if (!cands[index]) return;

  detail = cands[index].text;
  detail_type = cands[index].type;
  detail_risk = cands[index].risk;
  detail_reason = cands[index].reason;
  detail_shift = cands[index].shift_direction || shift_by_type(detail_type);

  s3_refl = "";
  input_box.value("");

  mem_params.attention_scope = 0.36;
  mem_params.amplification = min(1, mem_params.amplification + 0.18);
  mem_params.repetition = min(1, mem_params.repetition + 0.12);
  mem_params.omission = min(1, mem_params.omission + 0.14);

  echo_text = clean_mat(detail) + " is marked.\n" + detail_type + " / " + detail_risk + " / " + detail_shift + ".";
  note_text = detail_reason + " Write one concrete reflection around it, so it can remain inside the event for now.";

  input_box.attribute("placeholder", "This detail still has not left. Does it point to something deeper?");

  last_auto_ms = millis();

  update_buttons();
  place_dom();
}

// Stage 5
function name_mem_type(type_name) {
  if (stage !== 5) return;

  id_type = type_name;
  s5_seed = floor(random(1000000));

  let v = clean_mat(s5_pause || "this paused version");

  if (type_name === "memory fragment") {
    echo_text = short_text(v, 80) + "\nis named as a memory fragment.\nIt is not the whole truth, only a small part called back by the loop.";
  } else if (type_name === "a reconstruction") {
    echo_text = short_text(v, 80) + "\nis named as a reconstruction.\nIt is made from material, feeling, completion, and comparison.";
  } else if (type_name === "an enlarged detail") {
    echo_text = short_text(v, 80) + "\nis named as an enlarged local detail.\nIt is not the whole memory, only the place attention kept approaching.";
  }

  echo_text = polish_record(echo_text, 5);
  note_text = "Recognition complete. Now let the abstract judgement become one smaller question.";

  input_box.value("");
  input_box.removeAttribute("disabled");
  input_box.attribute("placeholder", "Let the heavy judgement become one smaller question.");

  let action = "stage5_identify_" + type_name;

  add_trace(echo_text, instant_record(action, 5, echo_text));
  request_outline(action, 5, echo_text);

  update_prompt();
  update_buttons();
}

function rewrite_s5_judge() {
  if (stage !== 5) return;

  if (id_type === "") {
    echo_text = "This thought still needs to be recognised first.\nIs it a fragment, a reconstruction, or an enlarged detail?";
    note_text = "Complete the recognition first.";
    return;
  }

  let value = input_box.value().trim();

  if (value === "") {
    echo_text = "That thought has been recognised.\nNow it needs to move from abstract judgement into one question small enough to hold.";
    note_text = "For example: change I am terrible into What exactly could be adjusted this time?";
    return;
  }

  s5_question = value;
  s5_seed = floor(random(1000000));

  echo_text = "The abstract judgement becomes one smaller question:\n" + short_text(s5_question, 90) + ".\nIt no longer has to describe the whole person.";
  echo_text = polish_record(echo_text, 5);

  note_text = "The smaller question has been kept. Now this memory can be given a quieter place.";

  input_box.value("");

  add_trace(echo_text, instant_record("stage5_concrete_question", 5, echo_text));
  request_outline("stage5_concrete_question", 5, echo_text);

  update_prompt();
  update_buttons();
}

// Stage 6
function rewrite_judge() {
  if (stage !== 6) return;

  rec_state.judge = true;
  s6_seed = floor(random(1000000));

  mem_params.self_judgement = max(0, mem_params.self_judgement - 0.32);
  mem_params.attention_scope = min(1, mem_params.attention_scope + 0.14);
  mem_params.memory_weight = max(0.35, mem_params.memory_weight - 0.12);

  echo_text = "This judgement is moved aside with care.\nIt no longer speaks for me, and no longer describes the whole person.\nIt becomes one heavy shape, now beginning to recede.";
  echo_text = polish_record(echo_text, 6);

  note_text = "The judgement version has receded.";

  for (let i = 0; i < echo_ghosts.length; i++) {
    echo_ghosts[i].weight *= 0.82;
    echo_ghosts[i].alpha *= 0.86;
  }

  add_trace(echo_text, instant_record("rewrite_judgement", 6, echo_text));
  request_outline("rewrite_judgement", 6, echo_text);

  update_prompt();
  update_buttons();
}

function archive_loop_ver() {
  if (stage !== 6) return;

  s6_seed = floor(random(1000000));

  for (let i = mem_log.length - 1; i >= 0; i--) {
    if (mem_log[i].stage === 4 && !mem_log[i].archived) {
      mem_log[i].archived = true;
      mem_log[i].weight = 0.2;
      mem_log[i].memory_type = "low-weight memory reconstruction";

      rec_state.archive = true;

      loop_heat = max(0, loop_heat - 0.12);
      mem_params.repetition = max(0, mem_params.repetition - 0.18);
      mem_params.amplification = max(0, mem_params.amplification - 0.15);
      mem_params.attention_scope = min(1, mem_params.attention_scope + 0.12);

      echo_text = "This returning version begins to move away:\n" + short_text(mem_log[i].system_output, 50) + ".\nIt does not disappear. It only leaves the centre of the frame.";
      echo_text = polish_record(echo_text, 6);

      note_text = "The memory reconstruction has moved into the background.";

      for (let j = 0; j < echo_ghosts.length; j++) {
        echo_ghosts[j].weight *= 0.72;
        echo_ghosts[j].alpha *= 0.8;
      }

      add_trace(echo_text, instant_record("archive_memory_reconstruction", 6, echo_text));
      request_outline("archive_memory_reconstruction", 6, echo_text);

      update_prompt();
      update_buttons();
      return;
    }
  }

  rec_state.archive = true;

  echo_text = "There is no higher-weight version left to move away.\nThe remaining trace has been marked as background material.";
  echo_text = polish_record(echo_text, 6);

  note_text = "The memory reconstruction has receded.";

  add_trace(echo_text, instant_record("archive_memory_reconstruction", 6, echo_text));
  request_outline("archive_memory_reconstruction", 6, echo_text);

  update_prompt();
  update_buttons();
}

function keep_clear_piece() {
  if (stage !== 6) return;

  if (!s6_first_done()) {
    echo_text = "The memory reconstruction and judgement version need to recede first.\nOnly then can the remaining material be arranged.";
    note_text = "Complete the first two actions first.";
    return;
  }

  let material = input_box.value().trim();

  if (material === "") {
    material = s5_question || refl_sum || last_echo(2) || frags.join(" / ") || detail;
  }

  if (material === "") {
    echo_text = "There is no material to keep yet.";
    note_text = "You can enter one concrete piece that is still clear and still usable.";
    return;
  }

  clear_piece = material;
  rec_state.material = true;
  s6_seed = floor(random(1000000));

  mem_params.memory_weight = max(0.35, mem_params.memory_weight - 0.18);
  mem_params.omission = max(0, mem_params.omission - 0.15);
  mem_params.attention_scope = min(1, mem_params.attention_scope + 0.15);

  echo_text = "One clear piece is kept:\n" + short_text(clear_piece, 60) + ".\nIt does not need to prove the whole self. It can simply be carried forward.";
  echo_text = polish_record(echo_text, 6);

  note_text = "The clear material has been kept.";

  input_box.value("");

  add_trace(echo_text, instant_record("keep_material", 6, echo_text));
  request_outline("keep_material", 6, echo_text);

  setTimeout(() => {
    enter_s7();
  }, 520);
}

function set_refl_edge() {
  if (stage !== 6) return;

  if (!s6_first_done()) {
    echo_text = "The memory reconstruction and judgement version need to recede first.\nOnly then can a boundary for reflection be set.";
    note_text = "Complete the first two actions first.";
    return;
  }

  if (refl_limit === 0) refl_limit = 1;
  else if (refl_limit === 1) refl_limit = 2;
  else if (refl_limit === 2) refl_limit = 3;
  else refl_limit = 1;

  rec_state.edge = true;
  s6_seed = floor(random(1000000));

  mem_params.repetition = max(0, mem_params.repetition - 0.12);
  mem_params.memory_weight = max(0.35, mem_params.memory_weight - 0.12);

  echo_text = "Reflection is given a soft edge:\nat most " + refl_limit + " adjustments.\nAfter that, this memory no longer needs to search for the best version.";
  echo_text = polish_record(echo_text, 6);

  note_text = "The boundary has been set. Reflection can end without searching for the best version again and again.";

  add_trace(echo_text, instant_record("set_boundary", 6, echo_text));
  request_outline("set_boundary", 6, echo_text);

  setTimeout(() => {
    enter_s7();
  }, 520);
}

// Stage 7
function enter_s7() {
  stage = 7;
  gen_count = 0;
  close_future = "";
  s7_ready_close = false;
  s7_seed = floor(random(1000000));
  dom_fade_started = false;

  echo_text = exp_sentence();
  echo_text = polish_record(echo_text, 7);

  note_text = "This memory can now be saved as experience. After saving, it can move into the background.";

  add_trace(echo_text, instant_record("stage7_low_weight_archive", 7, echo_text));
  request_outline("stage7_low_weight_archive", 7, echo_text);

  update_ctrl(false);
  update_mem_params();
  update_prompt();
  update_buttons();
}

function handle_s7_btn() {
  if (stage !== 7) return;
  if (is_closing || mem_closed) return;

  if (!s7_ready_close) save_s7_exp();
  else start_close();
}

function save_s7_exp() {
  if (stage !== 7) return;
  if (is_closing || mem_closed) return;

  let exp_text = exp_sentence();

  saved_exp = exp_text;
  future_note = input_box.value().trim();

  if (future_note === "") {
    future_note = "The next step can begin outside this memory.";
  }

  s7_seed = floor(random(1000000));

  localStorage.setItem("savedExperience", saved_exp);
  localStorage.setItem("futureIntention", future_note);

  echo_text = "This experience has been saved.\nIt can now recede and become quiet background experience.";
  echo_text = polish_record(echo_text, 7);

  note_text = "Saved. Final step: let the memory recede.";

  add_trace(echo_text, instant_record("save_experience", 7, echo_text));
  request_outline("save_experience", 7, echo_text);

  s7_ready_close = true;

  s7_feedback.active = true;
  s7_feedback.start_frame = frameCount;
  s7_feedback.text = "Saved.";

  for (let i = 0; i < echo_ghosts.length; i++) {
    echo_ghosts[i].weight *= 0.76;
    echo_ghosts[i].alpha *= 0.78;
    echo_ghosts[i].size *= 0.96;
  }

  update_prompt();
  update_buttons();
}

function start_close() {
  if (stage !== 7) return;
  if (is_closing || mem_closed) return;

  s7_feedback.active = false;
  s7_seed = floor(random(1000000));

  if (saved_exp === "") {
    saved_exp = exp_sentence();
    localStorage.setItem("savedExperience", saved_exp);
  }

  future_note = input_box.value().trim() || future_note || "The next step can begin outside this memory.";
  localStorage.setItem("futureIntention", future_note);

  close_future = future_note;

  is_closing = true;
  mem_closed = false;
  close_p = 0;
  close_start_frame = frameCount;

  close_content_fade = 1;
  close_overlay_a = 0;
  dom_fade_started = false;

  auto_on = false;

  view_target = 0.97;
  sys_target = 0.03;

  echo_text = "This memory is receding.\nIt does not disappear. It only leaves the centre of now.";
  echo_text = polish_record(echo_text, 7);

  note_text = "Final receding begins.";

  add_trace(echo_text, instant_record("let_memory_recede", 7, echo_text));
  request_outline("let_memory_recede", 7, echo_text);

  for (let i = 0; i < echo_ghosts.length; i++) {
    echo_ghosts[i].weight *= 0.12;
    echo_ghosts[i].alpha *= 0.24;
    echo_ghosts[i].size *= 0.86;
    echo_ghosts[i].x_offset += random(18, 60);
    echo_ghosts[i].y_offset += random(4, 22);
  }

  for (let i = 0; i < mem_log.length; i++) {
    if (mem_log[i].stage === 4 || mem_log[i].stage === 5 || mem_log[i].stage === 6) {
      mem_log[i].archived = true;
      mem_log[i].weight = 0.15;
    }
  }

  fade_dom_for_close();
}

// Local fallback text
function fallback_gen(stage_num) {
  if (stage_num === 1) {
    let material = clean_mat(frags.join(" / ") || "some memory echoes");
    return material + " rests near the surface.\nNo order has touched it yet.";
  }

  if (stage_num === 2) {
    let material = clean_mat(refl_sum || frags.join(" / ") || "these materials");
    let reason = clean_mat(refl_reason || "one possible cause");
    return material + " gathers into a light outline.\n" + reason + " stays as one soft thread, not the whole shape.";
  }

  if (stage_num === 3) {
    let d = clean_mat(detail || last_mat() || "this part");
    let outline = clean_mat(refl_sum || frags.join(" / ") || "the event");
    return d + " moves closer to the front.\nIt is still inside " + outline + ", but it grows brighter than the rest.";
  }

  if (stage_num === 4) return local_loop_text();

  if (stage_num === 5) {
    if (s5_question !== "") {
      return "The question remains visible.\nIt no longer expands into a judgement of the whole self.\nIt stays as one small place that can be looked at.";
    }

    if (id_type !== "") {
      return "The paused version is being named.\nIt begins to appear as a trace of processing,\nnot as the whole memory itself.";
    }

    return "The current version pauses here.\nIt is still present, but it can now be seen before it continues.";
  }

  if (stage_num === 6) {
    if (!s6_first_done()) {
      return "The memory reconstruction and judgement version are receding.\nThey still exist, but no longer stand at the centre of current judgement.";
    }

    return "The remaining material can be arranged.\nReflection does not need to continue forever.";
  }

  if (stage_num === 7) return exp_sentence();

  return "Some memory echoes are moving quietly.";
}

function local_loop_text() {
  let d = clean_mat(detail || last_mat() || "this part");
  let summary = clean_mat(refl_sum || frags.join(" / ") || "that event");
  let reason = clean_mat(refl_reason || "that reason");
  let shift = clean_mat(refl_shift || "the part that could have been better");

  let version = s4_ver();

  let early = [
    "Version " + version + "\n" + d + " returns through " + summary + ".\nOne small part seems able to explain the room,\nbut the explanation does not close.",
    "Version " + version + "\nThis time, " + d + " and " + reason + " attach to each other.\nThe event seems smoother,\nbut the gap is filled too silently.",
    "Version " + version + "\n" + d + " has not left.\nIt only changes into a more reasonable voice,\nslowly becoming brighter than the rest.",
    "Version " + version + "\n" + shift + " begins as a possible next step.\nThen it turns into something that should already have been done better.",
    "Version " + version + "\n" + summary + " opens for a moment.\nThen " + d + " steps forward,\nas if it knows where the thought will return."
  ];

  let mid = [
    "Version " + version + "\n" + d + " stands in the centre again.\n" + shift + " turns into something unfinished,\nas if one more accurate version could end it.",
    "Version " + version + "\nThe old echoes have not disappeared.\nThey only move around " + d + ",\neach one like evidence, each one still uncertain.",
    "Version " + version + "\n" + summary + " folds into a narrow point.\nMostly " + d + " remains,\nand the returning question of why.",
    "Version " + version + "\nIt almost feels understood.\nBut the closer it moves toward " + d + ",\nthe more only this part keeps glowing.",
    "Version " + version + "\n" + reason + " almost settles the event.\nThen " + shift + " becomes another demand,\nand the loop continues from there."
  ];

  let late = [
    "Version " + version + "\n" + d + " begins to speak for the whole event.\nWhat was only local\nnow feels like it might say something about who I am.",
    "Version " + version + "\n" + d + " is called back again.\nOther materials move into the background,\nleaving this echo asking to be confirmed again.",
    "Version " + version + "\n" + d + " no longer feels like an event detail.\nIt feels more like a judgement about the self,\nslow, repeated, difficult to leave.",
    "Version " + version + "\nThe memory narrows into a small opening.\nEvery path passes through " + d + "\nand returns to the same question.",
    "Version " + version + "\n" + summary + " is almost gone.\n" + d + " and " + reason + " remain,\narranged like evidence that cannot finish."
  ];

  if (loop_heat < 0.35) return random(early);
  if (loop_heat < 0.7) return random(mid);

  return random(late);
}

function s4_ver() {
  let base = [1, 2, 3, 7, 11, 17, 21, 26, 34, 42, 47];
  let index = s4_echo_count + compare_heat + stop_count;

  if (index < base.length) return nf(base[index], 2);

  let extra = index - base.length + 1;
  let next_num = 47 + extra;

  return nf(next_num, 2);
}

function exp_sentence() {
  let source = clean_mat(clear_piece || s5_question || refl_sum || frags.join(" / ") || detail || last_mat() || "this experience");

  if (refl_limit > 0) {
    return "This experience leaves a gentle reminder: " + short_text(source, 60) + ".\nIt can be adjusted " + refl_limit + " times, then it can rest.";
  }

  return "This experience leaves a quiet reminder: " + short_text(source, 60) + ".\nIt does not need to keep proving what kind of person I am.";
}

function last_echo(stage_num) {
  for (let i = mem_log.length - 1; i >= 0; i--) {
    if (mem_log[i].stage === stage_num && !mem_log[i].archived) {
      return mem_log[i].system_output || "";
    }
  }

  for (let i = mem_log.length - 1; i >= 0; i--) {
    if (mem_log[i].stage === stage_num) {
      return mem_log[i].system_output || "";
    }
  }

  return "";
}

// State updates
function stage_color() {
  if (stage === 4) return color(150, 70, 65);
  if (stage === 5) return color(190, 150, 75);
  if (stage === 6) return color(115, 165, 130);
  if (stage === 7 || mem_closed) return color(125, 155, 190);

  return color(165, 135, 85);
}

function update_ctrl(immediate = false) {
  view_ctrl = ctrl_levels[stage].viewer;
  sys_ctrl = ctrl_levels[stage].system;

  view_target = view_ctrl;
  sys_target = sys_ctrl;

  if (stage === 4) update_s4_ctrl();

  if (immediate) {
    view_show = view_target;
    sys_show = sys_target;
  }
}

function update_mem_params() {
  let presets = {
    1: {
      amplification: 0.1,
      omission: 0.1,
      self_judgement: 0.0,
      repetition: 0.0,
      memory_weight: 1.0,
      attention_scope: 1.0
    },
    2: {
      amplification: 0.2,
      omission: 0.2,
      self_judgement: 0.1,
      repetition: 0.1,
      memory_weight: 1.0,
      attention_scope: 0.85
    },
    3: {
      amplification: 0.45,
      omission: 0.4,
      self_judgement: 0.35,
      repetition: 0.45,
      memory_weight: 1.0,
      attention_scope: detail === "" ? 0.72 : 0.36
    },
    4: {
      amplification: 0.8,
      omission: 0.75,
      self_judgement: 0.75,
      repetition: 0.9,
      memory_weight: 1.0,
      attention_scope: 0.18
    },
    5: {
      amplification: 0.46,
      omission: 0.42,
      self_judgement: s5_question === "" ? 0.4 : 0.26,
      repetition: 0.28,
      memory_weight: 0.7,
      attention_scope: 0.58
    },
    6: {
      amplification: s6_first_done() ? 0.24 : 0.32,
      omission: s6_first_done() ? 0.2 : 0.28,
      self_judgement: rec_state.judge ? 0.1 : 0.22,
      repetition: rec_state.archive ? 0.1 : 0.22,
      memory_weight: 0.5,
      attention_scope: s6_first_done() ? 0.88 : 0.72
    },
    7: {
      amplification: 0.08,
      omission: 0.08,
      self_judgement: 0.03,
      repetition: 0.03,
      memory_weight: 0.2,
      attention_scope: 1.0
    }
  };

  mem_params = Object.assign({}, presets[stage]);
}

function apply_backend_params(params) {
  if (!params) return;

  if (typeof params.amplification === "number") mem_params.amplification = params.amplification;
  if (typeof params.omission === "number") mem_params.omission = params.omission;
  if (typeof params.self_judgement === "number") mem_params.self_judgement = params.self_judgement;
  if (typeof params.repetition === "number") mem_params.repetition = params.repetition;
  if (typeof params.memory_weight === "number") mem_params.memory_weight = params.memory_weight;
  if (typeof params.attention_scope === "number") mem_params.attention_scope = params.attention_scope;
}

// Text drawing
function draw_one_line(content, x, y, w) {
  if (!content) return;

  let original = String(content);
  let t = original;

  while (textWidth(t) > w && t.length > 1) {
    t = t.slice(0, -1);
  }

  if (t !== original && t.length > 3) {
    t = t.slice(0, -3) + "...";
  }

  text(t, x, y);
}

function draw_one_line_center(content, center_x, y, w) {
  if (!content) return;

  let original = String(content);
  let t = original;

  while (textWidth(t) > w && t.length > 1) {
    t = t.slice(0, -1);
  }

  if (t !== original && t.length > 3) {
    t = t.slice(0, -3) + "...";
  }

  textAlign(CENTER, TOP);
  text(t, center_x, y);
}

function draw_multi_line(content, x, y, w, line_h, max_lines) {
  if (!content) return;

  let text_content = String(content).replace(/\s+/g, " ").trim();
  let words = text_content.split(" ");
  let lines = [];
  let current_line = "";

  for (let i = 0; i < words.length; i++) {
    let word = words[i];

    while (textWidth(word) > w && word.length > 1) {
      let cut = word.length - 1;

      while (cut > 1 && textWidth(word.substring(0, cut) + "-") > w) {
        cut--;
      }

      let part = word.substring(0, cut) + "-";

      if (current_line !== "") {
        lines.push(current_line);
        current_line = "";
      }

      lines.push(part);
      word = word.substring(cut);

      if (lines.length >= max_lines) break;
    }

    if (lines.length >= max_lines) break;

    let test_line = current_line === "" ? word : current_line + " " + word;

    if (textWidth(test_line) <= w) {
      current_line = test_line;
    } else {
      if (current_line !== "") {
        lines.push(current_line);
        current_line = word;
      } else {
        lines.push(word);
        current_line = "";
      }
    }

    if (lines.length >= max_lines) break;
  }

  if (lines.length < max_lines && current_line !== "") {
    lines.push(current_line);
  }

  lines = lines.slice(0, max_lines);

  for (let i = 0; i < lines.length; i++) {
    text(lines[i], x, y + i * line_h);
  }
}

// Small helpers
function empty_echo_text() {
  if (stage === 1) return "Some memory echoes are moving quietly.";
  if (stage === 2) return "Waiting for a lightly arranged outline.";
  if (stage === 3) return "Waiting for a detail to surface by itself.";
  if (stage === 4) return "The echo is approaching the same place.";

  if (stage === 5) {
    if (id_type === "") return "Waiting to recognise this paused version.";
    if (s5_question === "") return "Waiting to let the judgement become a smaller question.";
    return "The smaller question has been held.";
  }

  if (stage === 6) {
    if (!s6_first_done()) return "Waiting for two overweighted versions to recede.";
    return "Waiting to keep the material that is still clear.";
  }

  if (stage === 7) {
    if (s7_ready_close) return "Final step: let the memory recede.";
    return "Waiting to save the experience, then let the memory return to the background.";
  }

  return "Some memory echoes are moving quietly.";
}

function short_text(input, max_len = 48) {
  if (!input) return "";

  let text = String(input).replace(/^["“”']+|["“”']+$/g, "");

  if (text.length <= max_len) return text;

  return text.substring(0, max_len - 3) + "...";
}

function keywords_from(input) {
  let cleaned = input.replace(/[.,!?;:]/g, " ");
  let parts = cleaned.split(/\s+/).filter(word => word.length > 1);

  if (stage === 1 && frags.length > 0) {
    return frags.slice(0, 5);
  }

  return parts.slice(0, 5);
}

function load_saved_exp() {
  saved_exp = localStorage.getItem("savedExperience") || "";
  future_note = localStorage.getItem("futureIntention") || "";
}