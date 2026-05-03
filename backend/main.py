# Part of this code was generated with the assistance of ChatGPT (5.0, free version, 21 April 2026) 

import os
import re
import random
from typing import Optional

os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"

import torch
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

try:
    from transformers import AutoTokenizer, AutoModelForCausalLM
    from peft import PeftModel
except Exception:
    AutoTokenizer = None
    AutoModelForCausalLM = None
    PeftModel = None


base_model_id = "Qwen/Qwen3-1.7B"
lora_dir = "./model/qwen_lora_reflection_rumination_v11"

use_model = True
device = "cuda" if torch.cuda.is_available() else "cpu"

tokenizer = None
model = None


app = FastAPI(title="Reflection Rumination Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class mem_item(BaseModel):
    stage: Optional[int] = 1
    viewer_material: Optional[str] = ""
    system_output: Optional[str] = ""
    selected_detail: Optional[str] = ""
    memory_type: Optional[str] = ""
    loop_intensity: Optional[float] = 0.0
    viewer_control: Optional[float] = 1.0
    system_control: Optional[float] = 0.0


class gen_req(BaseModel):
    stage: int
    user_text: Optional[str] = ""
    fragments: Optional[list[str]] = Field(default_factory=list)
    keywords: Optional[list[str]] = Field(default_factory=list)
    emotion: Optional[str] = ""

    selected_detail: Optional[str] = ""
    selected_detail_type: Optional[str] = ""
    selected_detail_risk: Optional[str] = ""
    selected_detail_reason: Optional[str] = ""
    identified_type: Optional[str] = ""

    reconstruction_mode: Optional[str] = ""
    transformation_mode: Optional[str] = ""

    generation_count: Optional[int] = 0
    loop_intensity: Optional[float] = 0.0
    viewer_control: Optional[float] = 1.0
    system_control: Optional[float] = 0.0

    reasonable_material: Optional[str] = ""
    reflection_boundary: Optional[int] = 0
    recovery_action: Optional[str] = ""

    history: Optional[list[mem_item]] = Field(default_factory=list)


class cand_req(BaseModel):
    text: Optional[str] = ""
    fragments: Optional[list[str]] = Field(default_factory=list)
    history: Optional[list[mem_item]] = Field(default_factory=list)


@app.on_event("startup")
def load_mem_model():
    global tokenizer, model

    if not use_model:
        print("use_model=False. Using local fallback.")
        return

    if AutoTokenizer is None or AutoModelForCausalLM is None or PeftModel is None:
        print("transformers / peft is not fully installed. Using local fallback.")
        return

    try:
        print("Loading base model:", base_model_id)

        tokenizer = AutoTokenizer.from_pretrained(
            base_model_id,
            trust_remote_code=True
        )

        base_model = AutoModelForCausalLM.from_pretrained(
            base_model_id,
            trust_remote_code=True,
            torch_dtype=torch.float16 if device == "cuda" else torch.float32,
            device_map="auto" if device == "cuda" else None
        )

        if os.path.exists(lora_dir):
            print("Loading LoRA:", lora_dir)
            model = PeftModel.from_pretrained(base_model, lora_dir)
        else:
            print("LoRA path not found. Using base model.")
            model = base_model

        model.eval()
        print("Model loaded. device =", device)

    except Exception as e:
        print("Model loading failed. Using local fallback.")
        print(e)
        tokenizer = None
        model = None


@app.get("/")
def root():
    return {
        "status": "running",
        "model_loaded": model is not None,
        "device": device
    }


@app.post("/generate")
def generate(req: gen_req):
    source_text = build_source(req)

    if model is not None:
        output = gen_by_model(req, source_text)
    else:
        output = fallback_gen(req)

    return build_reply(req, output, "")


@app.post("/analyze_detail_candidates")
def analyze_details(req: cand_req):
    source = merge_cand_source(req)
    candidates = extract_cands(source)

    if len(candidates) == 0:
        candidates = default_cands(req)

    return {
        "candidates": candidates[:3]
    }


def build_reply(req: gen_req, output: str, next_action: str):
    cleaned = clean_out(output)

    if bad_out(cleaned):
        cleaned = fallback_gen(req)

    cleaned = repair_anchor(req, cleaned)
    cleaned = polish_stage_text(cleaned, req.stage)

    mem_line = make_mem_line(req, cleaned)
    mem_line = polish_stage_text(mem_line, req.stage)

    return {
        "output": cleaned,
        "reassembled_outline": mem_line,
        "processing_params": proc_params(req),
        "suggested_next_action": next_action
    }


def stage_lang_rules(stage: int) -> str:
    if stage == 1:
        return """
Language identity for Stage 1:
- Fragmented, sensory, unfinished.
- Do not explain why anything happened.
- Do not organise the material into a full story.
- Do not judge the self.
- Keep the fragments separate.
- Use short image-based lines.
- The poetry should feel like scattered traces.
"""

    if stage == 2:
        return """
Language identity for Stage 2:
- Gentle, reflective, event-level.
- Connect materials lightly.
- Use possible cause, possible direction, and temporary outline.
- Keep all explanation revisable.
- Do not turn reflection into identity judgement.
- The poetry should feel like careful arrangement.
"""

    if stage == 3:
        return """
Language identity for Stage 3:
- Narrowing, slightly tense, still poetic.
- One detail, cause, object, or sensation begins to gain weight.
- The wider context should become quieter.
- Allow a small drift toward self-evaluation, but do not fully become identity judgement yet.
- The poetry should feel like attention being pulled inward.
"""

    if stage == 4:
        return """
Language identity for Stage 4:
- Repetitive, sticky, compressed, difficult to exit.
- Less poetic than the other stages.
- Use version logic, comparison, failed stopping, correction, and self-measurement.
- Local detail may expand into abstract self-judgement.
- Do not soothe, resolve, or open an exit.
- The language can feel harder, more repetitive, and more trapped.
"""

    if stage == 5:
        return """
Language identity for Stage 5:
- Paused, observational, and gently poetic.
- The loop has stopped moving for a moment.
- Name the version as partial, made, reconstructed, or enlarged.
- The poetry should be quiet and precise, like seeing seams on a surface.
- Do not create a new rumination version.
- Do not fully resolve the memory.
"""

    if stage == 6:
        return """
Language identity for Stage 6:
- Warm, grounded, increasingly poetic.
- The field of attention opens again.
- Concrete material returns from self-judgement to event-level reflection.
- Keep the useful part, lower the authority of the repeated version.
- The poetry should feel like weight being redistributed.
- Use spatial language: room, edge, frame, distance, hand, ground, threshold.
"""

    if stage == 7:
        return """
Language identity for Stage 7:
- The most spacious and poetic stage.
- The memory becomes low-weight experience.
- It does not disappear; it recedes.
- Attention turns toward future movement.
- Use distance, background, small light, quiet trace, open room, next step, horizon.
- The language should feel like a soft exit.
"""

    return """
Use short English artwork text.
Stay close to the viewer's material.
"""


def stage_avoid_rules(stage: int) -> str:
    if stage == 1:
        return """
Avoid:
- because
- therefore
- this means
- the event
- I should
- I am
- full explanation
"""

    if stage == 2:
        return """
Avoid:
- always
- never
- proof
- failure
- final truth
- identity judgement
"""

    if stage == 3:
        return """
Avoid:
- full identity conclusions
- complete resolution
- therapy advice
- saying the loop is already solved
"""

    if stage == 4:
        return """
Avoid:
- gently
- softly
- healing
- safe
- resolved
- it is okay
- clear exit
- complete comfort
"""

    if stage == 5:
        return """
Avoid:
- new Version numbers
- stronger self-judgement
- saying the problem is solved
- turning the paused version into advice
"""

    if stage == 6:
        return """
Avoid:
- vague comfort
- everything is fine
- erasing the memory
- making the memory disappear
- abstract advice
"""

    if stage == 7:
        return """
Avoid:
- reopening causes
- analysing again
- new judgement
- new version comparison
- making the exit sound like deletion
"""

    return ""


def stage_shape(stage: int) -> str:
    if stage == 1:
        return "Output one to two short lines. Keep them fragmentary."

    if stage == 2:
        return "Output two lines. Line 1 arranges the event softly. Line 2 keeps it open."

    if stage == 3:
        return "Output two to three lines. Let the field narrow."

    if stage == 4:
        return "Output three to five lines. The first line may be a Version number."

    if stage == 5:
        return "Output two to three lines. The rhythm should feel paused."

    if stage == 6:
        return "Output two to three lines. The rhythm should feel grounded and opening."

    if stage == 7:
        return "Output two to three lines. Leave more air and distance."

    return "Output short English artwork text."


def polish_stage_text(text: str, stage: int) -> str:
    if not text:
        return text

    text = plain(text)

    if stage == 1:
        return polish_s1(text)

    if stage == 2:
        return polish_s2(text)

    if stage == 3:
        return polish_s3(text)

    if stage == 4:
        return polish_s4(text)

    if stage == 5:
        return polish_s5(text)

    if stage == 6:
        return polish_s6(text)

    if stage == 7:
        return polish_s7(text)

    return text.strip()


def polish_s1(text: str) -> str:
    swaps = {
        "This memory": "This trace",
        "this memory": "this trace",
        "the event": "the room",
        "forms a temporary outline": "stays near the surface",
        "becomes a temporary outline": "stays unfinished",
        "is explained": "is not explained yet",
        "because": "beside",
    }

    return swap_words(text, swaps)


def polish_s2(text: str) -> str:
    swaps = {
        "final explanation": "temporary thread",
        "final truth": "temporary shape",
        "is kept": "is held lightly",
        "is processed": "is arranged",
        "self-judgement": "small self-measurement",
        "must": "may",
        "proves": "suggests",
    }

    return swap_words(text, swaps)


def polish_s3(text: str) -> str:
    swaps = {
        "This memory": "This frame",
        "this memory": "this frame",
        "is kept": "stays visible",
        "is processed": "is pulled forward",
        "becomes central": "takes the front of the frame",
        "the whole event": "the wider room",
        "final judgement": "early judgement",
    }

    return swap_words(text, swaps)


def polish_s4(text: str) -> str:
    swaps = {
        "gently": "",
        "softly": "",
        "quietly": "",
        "warmly": "",
        "soft": "",
        "gentle": "",
        "quiet trace": "returning version",
        "small light": "mark",
        "drifts": "returns",
        "recedes": "comes back",
        "lowers its voice": "stays active",
        "opens again": "fails to close",
        "one question small enough to hold": "one question that will not close",
        "is folded into quiet experience": "is pulled back into the loop",
        "does not need to prove the whole self": "starts to feel like proof",
    }

    text = swap_words(text, swaps)
    text = re.sub(r"\s+", " ", text)
    text = text.replace("\n ", "\n")

    return text.strip()


def polish_s5(text: str) -> str:
    swaps = {
        "is identified": "is named",
        "is recognised": "is seen",
        "is processed": "shows its seams",
        "concrete question": "question small enough to hold",
        "final fact": "whole truth",
        "the loop is interrupted": "the loop is held still",
        "This memory": "This version",
        "this memory": "this version",
    }

    return swap_words(text, swaps)


def polish_s6(text: str) -> str:
    swaps = {
        "is reweighted": "is given a quieter place",
        "authority is lowered": "its voice grows softer",
        "self-judgement": "heavy judgement",
        "usable material": "clear piece that can still be carried",
        "concrete question": "question small enough to return to",
        "does not need to prove anything": "does not need to prove the whole self",
        "is moved away": "is placed farther from the centre",
        "This memory": "This material",
        "this memory": "this material",
    }

    return swap_words(text, swaps)


def polish_s7(text: str) -> str:
    swaps = {
        "is saved as low-weight experience": "is folded into quiet experience",
        "low-weight experience": "quiet background experience",
        "moves into the background": "drifts toward the background",
        "move into the background": "drift toward the background",
        "no longer central": "no longer holds the centre",
        "the future": "what comes next",
        "future direction": "next opening",
        "This memory": "This trace",
        "this memory": "this trace",
        "does not disappear": "does not disappear; it only grows distant",
    }

    return swap_words(text, swaps)


def swap_words(text: str, swaps: dict[str, str]) -> str:
    for old, new in swaps.items():
        text = text.replace(old, new)

    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n\s+", "\n", text)

    return text.strip()


def make_mem_line(req: gen_req, gen_text: str) -> str:
    pal = build_mem_palette(req)
    parts = split_mem_parts(req)
    plan = choose_shift_plan(req, parts, pal)

    stage = req.stage
    count = req.generation_count or 0
    loop = req.loop_intensity or 0.0

    op = plan.get("op", "")

    seen = mem_phrase(plan.get("seen", ""), 72)
    dim = mem_phrase(plan.get("dim", ""), 72)
    weight = mem_phrase(plan.get("weight", ""), 72)

    fragments = pal.get("fragments", "")
    outline = pal.get("outline", "") or fragments or "the event"
    reason = pal.get("reason", "") or weight or "one possible cause"
    shift = pal.get("shift", "") or "one possible adjustment"
    detail = pal.get("detail", "") or seen or "one detail"
    question = pal.get("question", "") or req.reasonable_material or detail
    sense = pal.get("sense", "") or seen or fragments
    paused = pal.get("paused", "") or gen_text or detail
    echo = mem_phrase(gen_text, 90)

    if not seen or seen == "this experience":
        seen = detail

    if not dim or dim == "this experience":
        dim = "the surrounding material"

    if not weight or weight == "this experience":
        weight = "the unfinished pressure"

    if stage == 1:
        lines = [
            f"{seen} stays near the surface, not yet asked to explain itself.",
            f"{seen} arrives before the event has a shape.",
            f"{sense} is only a trace for now, still open at the edges.",
            f"{seen} and {dim} rest apart, with no order pressing between them.",
            f"The record holds {seen} as a small piece of weather.",
            f"{seen} floats beside the other fragments, unfinished and still warm."
        ]

    elif stage == 2:
        lines = [
            f"{outline} gathers into a light outline; {reason} stays as one soft thread.",
            f"{seen} finds a gentle edge, but the shape is still allowed to change.",
            f"{shift} points forward without becoming a verdict.",
            f"The fragments lean toward {outline}, then leave room around the edge.",
            f"{reason} connects two pieces softly, without closing the whole memory.",
            f"{seen} is placed inside the event, where it can be held more lightly."
        ]

    elif stage == 3:
        lines = [
            f"{detail} grows brighter, and the wider outline lowers its voice.",
            f"Attention leans toward {seen}; the rest of the room becomes quiet.",
            f"{reason} gathers around {detail}, making the edge harder to leave.",
            f"{shift} is still nearby, but now it waits behind {detail}.",
            f"{sense} arrives first, pulling {detail} gently into the centre.",
            f"{dim} dims at the edge; {seen} begins to hold the frame."
        ]

    elif stage == 4:
        lines = loop_mem_lines(
            op=op,
            outline=outline,
            detail=detail,
            seen=seen,
            dim=dim,
            weight=weight,
            reason=reason,
            shift=shift,
            sense=sense
        )

    elif stage == 5:
        lines = [
            f"{paused} is held still, one made shape among many.",
            f"The version around {detail} stops moving long enough to show its seams.",
            f"{question} becomes a question small enough to hold.",
            f"The returning material is named before it can grow again.",
            f"{echo} appears as something made, with one visible edge.",
            f"The loop grows quiet; {detail} no longer has to be obeyed at once."
        ]

    elif stage == 6:
        lines = [
            f"{question} returns to the size of the event; its voice grows softer.",
            f"{detail} stays in the room, but no longer stands at the centre.",
            f"{seen} is kept as a clear piece, not as proof.",
            f"The returning version is not erased; it is given a quieter place.",
            f"{outline} opens again around {detail}.",
            f"{weight} loosens its hold, while the concrete material remains.",
            f"The frame widens; {detail} becomes one part of the room again."
        ]

    elif stage == 7:
        lines = [
            f"{seen} is folded into quiet experience.",
            f"{detail} drifts toward the background; the centre opens again.",
            f"The record holds one soft trace of {seen}, without asking it to continue.",
            f"{outline} remains available, but it no longer holds the room.",
            f"{question} becomes experience, not a door back into the loop.",
            f"The memory keeps a small light at the edge, while attention turns outward.",
            f"What was once central becomes a distant note for what comes next."
        ]

    else:
        lines = [
            f"{seen} is briefly held as a soft temporary shape."
        ]

    seed = (
        stage * 47
        + count * 19
        + int(loop * 100)
        + len(op) * 7
        + random.randint(0, 999)
    )

    text = lines[seed % len(lines)]
    text = clean_out(text)

    if bad_out(text):
        text = fallback_mem_line(req)

    return text


def loop_mem_lines(
    op: str,
    outline: str,
    detail: str,
    seen: str,
    dim: str,
    weight: str,
    reason: str,
    shift: str,
    sense: str
) -> list[str]:
    if op == "compress":
        return [
            f"{outline} folds inward around {detail}; one small point starts to fill the room.",
            f"Several pieces gather inside {seen}, making it larger than its size.",
            f"The wider event folds inward until mostly {detail} remains.",
            f"{dim} is pushed back, and {seen} begins to act like the whole event."
        ]

    if op == "fix_fail":
        return [
            f"{shift} begins as a correction, then becomes another demand.",
            f"The corrected version still circles {detail}.",
            f"{seen} is adjusted again, but the pressure does not close.",
            f"One better version seems near, then moves farther away."
        ]

    if op == "compare_trap":
        return [
            f"Two echoes stay open around {detail}; neither one becomes a door out.",
            f"{detail} is checked against another shape, and the checking continues.",
            f"The difference between versions grows smaller, while comparison becomes harder to leave.",
            f"{reason} and {shift} compete, and {seen} stays active."
        ]

    if op == "cause_loop":
        return [
            f"{reason} almost explains the event, then needs explaining again.",
            f"The cause does not close the loop; it gives {detail} another entrance.",
            f"{seen} keeps returning through the question of why.",
            f"Each reason opens another reason behind it."
        ]

    if op == "demand":
        return [
            f"{shift} stops being a direction and becomes a demand.",
            f"What could be changed starts to sound like what should already have been done.",
            f"{seen} is measured against a version that keeps moving away.",
            f"The next improvement becomes another way to return."
        ]

    if op == "id_shift":
        return [
            f"{detail} starts to speak beyond the event that first held it.",
            f"A local detail is treated like evidence.",
            f"{seen} becomes too small to hold the judgement placed on it.",
            f"The event narrows until it sounds like a private measurement."
        ]

    if op == "exit_fail":
        return [
            f"The wish to stop leaves a mark, and the mark becomes another way back to {detail}.",
            f"Stopping changes the room for a second; then {seen} uses the pause as an entrance.",
            f"The pause does not cut the loop; it gives {detail} another doorway.",
            f"The failed exit is stored beside the version, and the version begins again."
        ]

    return [
        f"{outline} narrows around {detail}; the same material returns with pressure.",
        f"{seen} comes back in another shape, while {dim} waits behind it.",
        f"{weight} starts to sound larger than the event that first made it.",
        f"{sense} pulls the thought back before explanation can settle."
    ]


def fallback_mem_line(req: gen_req) -> str:
    material = fallback_mat(req)

    if req.stage == 1:
        return f"{material} stays loose near the surface."

    if req.stage == 2:
        return f"{material} gathers into a light outline."

    if req.stage == 3:
        return f"{material} grows brighter while the wider room grows quiet."

    if req.stage == 4:
        return f"{material} returns in another version, still carrying the old pressure."

    if req.stage == 5:
        return f"{material} is held still as one made shape."

    if req.stage == 6:
        return f"{material} remains, but its voice becomes softer."

    if req.stage == 7:
        return f"{material} is folded into quiet experience."

    return f"{material} is briefly held in the record."


def build_mem_palette(req: gen_req) -> dict[str, str]:
    user_text = req.user_text or ""
    history = req.history or []

    fragments = " / ".join([
        x.strip()
        for x in (req.fragments or [])
        if x and x.strip()
    ])

    outline = (
        read_label(user_text, "Brief outline")
        or read_label(user_text, "Initial reflection")
        or read_label(user_text, "Viewer reflection")
        or ""
    )

    reason = (
        read_label(user_text, "Possible reason")
        or req.selected_detail_reason
        or ""
    )

    shift = read_label(user_text, "Possible adjustment") or ""

    detail = (
        req.selected_detail
        or read_label(user_text, "Repeatedly returned detail")
        or read_label(user_text, "Selected detail")
        or mem_anchor(req)
    )

    question = (
        read_label(user_text, "Concrete question")
        or req.reasonable_material
        or ""
    )

    paused = read_label(user_text, "Current paused version") or ""
    future = read_label(user_text, "Future direction") or ""

    recent = recent_view(history)
    echoes = recent_echoes(history, req.stage)

    source = " ".join([
        user_text,
        fragments,
        outline,
        reason,
        shift,
        detail,
        question,
        paused,
        recent
    ])

    judge = find_judge(source)
    sense = find_sense(source)

    if not sense and req.emotion:
        sense = req.emotion

    return {
        "fragments": mem_phrase(fragments, 180),
        "outline": mem_phrase(outline, 180),
        "reason": mem_phrase(reason, 150),
        "shift": mem_phrase(shift, 150),
        "detail": mem_phrase(detail, 150),
        "question": mem_phrase(question, 180),
        "paused": mem_phrase(paused, 200),
        "future": mem_phrase(future, 180),
        "judge": mem_phrase(judge, 150),
        "sense": mem_phrase(sense, 150),
        "recent": mem_phrase(recent, 220),
        "echoes": echoes
    }


def split_mem_parts(req: gen_req) -> dict[str, list[str]]:
    source_parts = []

    if req.user_text:
        source_parts.append(req.user_text)

    if req.fragments:
        source_parts.extend(req.fragments)

    if req.keywords:
        source_parts.extend(req.keywords)

    if req.selected_detail:
        source_parts.append(req.selected_detail)

    if req.selected_detail_reason:
        source_parts.append(req.selected_detail_reason)

    if req.reasonable_material:
        source_parts.append(req.reasonable_material)

    if req.emotion:
        source_parts.append(req.emotion)

    if req.history:
        for item in req.history[-10:]:
            if item.viewer_material:
                source_parts.append(item.viewer_material)
            if item.system_output:
                source_parts.append(item.system_output)
            if item.selected_detail:
                source_parts.append(item.selected_detail)

    source = " ".join(source_parts)
    source = plain(source)
    source = drop_labels(source)

    words = re.split(r"[\s,，。.!?;:；：/、\n\r\t]+", source)
    words = [
        w.strip().strip('"“”()[]{}')
        for w in words
        if w and len(w.strip()) >= 2
    ]

    stop_words = {
        "Original", "material", "Brief", "outline", "Possible", "reason",
        "adjustment", "Selected", "detail", "Viewer", "reflection",
        "Current", "paused", "version", "Identified", "type",
        "Concrete", "question", "none", "yes", "not", "the", "and",
        "with", "from", "into", "that", "this", "there", "here",
        "stage", "action", "choose", "echo", "again", "returned",
        "repeatedly", "existing", "risk", "shift", "direction",
        "previous", "current", "still", "usable", "receded",
        "judgement", "memory", "event", "one", "two", "three",
        "is", "are", "was", "were", "be", "being", "been",
        "as", "to", "of", "in", "on", "it", "its", "for", "or",
        "has", "have", "had", "does", "did", "can", "could",
        "would", "should", "may", "might"
    }

    stop_words_lower = {x.lower() for x in stop_words}
    clean_words = []

    for word in words:
        if len(word) > 48:
            continue

        if word in stop_words or word.lower() in stop_words_lower:
            continue

        if re.fullmatch(r"\d+", word):
            continue

        if word not in clean_words:
            clean_words.append(word)

    objects = pick_tags(clean_words, [
        "screen", "document", "deadline", "prompt", "dataset", "model",
        "note", "file", "work", "project", "version", "text", "room",
        "light", "voice", "sentence", "detail", "computer", "window",
        "desk", "interface", "image", "word", "line", "page", "draft",
        "code", "backend", "frontend", "training", "inference", "LoRA",
        "LLM", "Qwen", "FastAPI", "p5", "paper", "submission",
        "sketch", "prototype", "folder", "record", "trace"
    ])

    actions = pick_tags(clean_words, [
        "adjust", "rewrite", "optimise", "optimize", "compare", "finish",
        "submit", "change", "check", "return", "repeat", "stop", "continue",
        "improve", "arrange", "train", "generate", "think", "write",
        "revise", "debug", "test", "choose", "save", "pause", "close",
        "connect", "move", "recede", "surface", "look", "approach",
        "make", "build", "read", "leave", "keep", "hold", "fix"
    ])

    emotions = pick_tags(clean_words, [
        "busy", "anxious", "excited", "proud", "tired", "worried",
        "afraid", "stuck", "uncertain", "warm", "cold", "heavy",
        "light", "achievement", "pressure", "nervous", "relieved",
        "expecting", "expectation", "alive", "love", "fear", "care",
        "焦虑", "期待", "成就感", "繁忙", "热爱", "担心"
    ])

    time_marks = pick_tags(clean_words, [
        "again", "still", "before", "after", "next", "then", "always",
        "already", "later", "first", "finally", "unfinished", "once",
        "twice", "each", "every", "deadline", "time", "today", "tomorrow",
        "night", "morning", "soon", "late", "early"
    ])

    judge = pick_tags(clean_words, [
        "better", "enough", "perfect", "wrong", "failed", "fault",
        "should", "could", "bad", "accurate", "why", "best",
        "worse", "right", "complete", "incomplete", "negative",
        "prove", "quality", "improve", "reasonable", "terrible",
        "mistake", "failure", "notgood", "judge"
    ])

    open_parts = pick_tags(clean_words, [
        "unfinished", "unclear", "gap", "blank", "missing", "pause",
        "remain", "question", "stuck", "not", "still", "open",
        "unsettled", "uncertain", "incomplete", "edge", "almost",
        "silence", "hesitation", "maybe"
    ])

    details = []

    if req.selected_detail:
        details.append(req.selected_detail)

    for word in clean_words:
        detail_type = guess_detail(word)

        if detail_type in [
            "detail",
            "event detail",
            "error / mistake",
            "sensory residue",
            "pause / blank",
            "self-judgement"
        ]:
            if word not in details:
                details.append(word)

    remaining = []

    for word in clean_words:
        if (
            word not in objects
            and word not in actions
            and word not in emotions
            and word not in time_marks
            and word not in judge
            and word not in open_parts
            and word not in details
        ):
            remaining.append(word)

    return {
        "objects": objects[:10],
        "actions": actions[:10],
        "emotions": emotions[:10],
        "time": time_marks[:10],
        "judge": judge[:10],
        "open": open_parts[:10],
        "details": details[:10],
        "rest": remaining[:12],
        "all": clean_words[:34]
    }


def pick_tags(words: list[str], tags: list[str]) -> list[str]:
    results = []

    for word in words:
        word_lower = word.lower()

        for tag in tags:
            tag_lower = tag.lower()

            if tag_lower in word_lower or word_lower in tag_lower:
                if word not in results:
                    results.append(word)

    return results


def pick_parts(
    parts: dict[str, list[str]],
    names: list[str],
    min_count: int = 1,
    max_count: int = 3
) -> str:
    pool = []

    for name in names:
        pool.extend(parts.get(name, []))

    pool = [x for x in pool if x and x.strip()]

    unique = []

    for item in pool:
        if item not in unique:
            unique.append(item)

    if not unique:
        unique = parts.get("all", [])

    if not unique:
        return "this experience"

    random.shuffle(unique)

    upper = min(max_count, len(unique))
    lower = min(min_count, upper)
    count = random.randint(lower, upper)

    return " / ".join(unique[:count])


def choose_shift_plan(
    req: gen_req,
    parts: dict[str, list[str]],
    pal: dict[str, str]
) -> dict[str, str]:
    stage = req.stage
    count = req.generation_count or 0
    loop = req.loop_intensity or 0.0
    mode = (req.transformation_mode or "").strip().lower()

    detail = pal.get("detail", "") or pick_parts(parts, ["details", "objects"], 1, 2)
    outline = pal.get("outline", "") or pal.get("fragments", "") or pick_parts(parts, ["all"], 2, 4)
    reason = pal.get("reason", "") or pick_parts(parts, ["open", "judge", "emotions"], 1, 2)
    shift = pal.get("shift", "") or pick_parts(parts, ["actions", "judge"], 1, 2)
    question = pal.get("question", "") or pick_parts(parts, ["judge", "actions", "open"], 1, 2)
    sense = pal.get("sense", "") or pick_parts(parts, ["objects", "emotions"], 1, 2)
    future = pal.get("future", "") or pick_parts(parts, ["actions", "objects", "rest"], 1, 2)

    if stage == 1:
        plans = [
            make_plan("fragments", pick_parts(parts, ["objects", "emotions", "rest"], 2, 4), "", "", "Keep viewer materials separate."),
            make_plan("sense_echo", sense, pick_parts(parts, ["actions", "rest"], 1, 2), "", "Let sensory residue appear before story."),
            make_plan("open_line", pick_parts(parts, ["open", "rest", "objects"], 1, 3), pick_parts(parts, ["emotions"], 1, 2), "", "Let one fragment stop before it becomes a sentence."),
            make_plan("float", pick_parts(parts, ["objects", "actions", "emotions"], 3, 5), "", "", "Place materials beside each other without hierarchy.")
        ]

    elif stage == 2:
        plans = [
            make_plan("outline", outline, pick_parts(parts, ["emotions", "open"], 1, 2), reason, "Arrange fragments into a temporary event outline."),
            make_plan("cause", reason, pick_parts(parts, ["objects", "emotions"], 1, 2), "", "Use the cause as a bridge, not a conclusion."),
            make_plan("small_shift", shift, outline, "", "Let the adjustment point forward without judging the self."),
            make_plan("open_cause", pick_parts(parts, ["objects", "actions"], 1, 2), pick_parts(parts, ["emotions", "rest"], 1, 2), reason, "Make a light relation between two materials.")
        ]

    elif stage == 3:
        plans = [
            make_plan("foreground", detail, outline, sense, "Let one detail become more visible than the event outline."),
            make_plan("fade", detail, shift, pick_parts(parts, ["judge", "open"], 1, 2), "Let the possible adjustment become less reachable."),
            make_plan("stick", reason, shift, detail, "Let the possible cause attach itself to the detail."),
            make_plan("narrow", pick_parts(parts, ["objects", "details"], 1, 2), pick_parts(parts, ["rest", "actions", "emotions"], 1, 3), pick_parts(parts, ["judge"], 1, 2), "Show attention narrowing."),
            make_plan("self_measure", detail, outline, pick_parts(parts, ["judge", "emotions"], 1, 2), "Let a local detail begin leaning toward self-measurement.")
        ]

    elif stage == 4:
        plans = [
            make_plan("compress", pick_parts(parts, ["objects", "details"], 1, 2), pick_parts(parts, ["emotions", "rest", "actions"], 1, 3), pick_parts(parts, ["judge", "open"], 1, 2), "Compress several materials into one repeated point."),
            make_plan("fix_fail", shift, outline, pick_parts(parts, ["judge"], 1, 2), "Let correction become another demand."),
            make_plan("compare_trap", detail, reason, pick_parts(parts, ["open", "judge"], 1, 2), "Make versions compete without resolving."),
            make_plan("cause_loop", reason, detail, pick_parts(parts, ["open", "judge"], 1, 2), "Let cause become another thing to explain."),
            make_plan("demand", shift, outline, pick_parts(parts, ["judge", "emotions"], 1, 2), "Let adjustment become a demand."),
            make_plan("id_shift", detail, outline, pick_parts(parts, ["judge", "emotions"], 1, 2), "Let local material expand into self-measurement."),
            make_plan("exit_fail", pick_parts(parts, ["open", "time"], 1, 2), pick_parts(parts, ["objects", "emotions"], 1, 2), pick_parts(parts, ["actions", "judge"], 1, 2), "Let stopping become part of the loop.")
        ]

    elif stage == 5:
        plans = [
            make_plan("pause", pal.get("paused", "") or detail, outline, question, "Hold the version still."),
            make_plan("name", pal.get("paused", "") or detail, sense, question, "Name the version as made or reconstructed."),
            make_plan("separate", question or detail, pick_parts(parts, ["judge", "emotions"], 1, 2), "", "Separate concrete material from enlarged judgement."),
            make_plan("question", question or detail, outline, pick_parts(parts, ["judge"], 1, 2), "Turn abstract judgement into one visible question.")
        ]

    elif stage == 6:
        plans = [
            make_plan("lower", question or detail, pick_parts(parts, ["judge", "open"], 1, 2), "", "Keep the material while lowering its authority."),
            make_plan("return", outline, detail, question, "Place the detail back inside the larger event."),
            make_plan("keep", req.reasonable_material or shift or question, pick_parts(parts, ["judge", "emotions"], 1, 2), "", "Keep a usable piece without letting it become proof."),
            make_plan("limit", question or shift or detail, pick_parts(parts, ["time", "open"], 1, 2), "", "Give reflection a boundary without erasing the memory."),
            make_plan("widen", outline, detail, reason, "Let the field of attention widen again.")
        ]

    elif stage == 7:
        plans = [
            make_plan("archive", req.reasonable_material or question or outline, detail, "", "Save material as low-weight experience."),
            make_plan("distance", sense or detail, outline, "", "Let one trace move into the background."),
            make_plan("future", future, detail, "", "Let attention turn forward."),
            make_plan("experience", req.reasonable_material or outline or question, sense or detail, "", "Turn the material into quiet experience."),
            make_plan("exit", future or "what comes next", outline, "", "Open an exit without deleting the memory.")
        ]

    else:
        plans = [
            make_plan("default", detail, outline, "", "Use viewer material concretely.")
        ]

    if mode:
        matching = [
            plan for plan in plans
            if mode in plan.get("op", "").lower()
        ]

        if matching:
            return matching[0]

    index = (
        count
        + int(loop * 10)
        + stage * 7
        + random.randint(0, 999)
    ) % len(plans)

    return plans[index]


def make_plan(op: str, seen: str, dim: str, weight: str, relation: str) -> dict[str, str]:
    return {
        "op": op,
        "seen": seen or "",
        "dim": dim or "",
        "weight": weight or "",
        "relation": relation or ""
    }


def plan_text(plan: dict[str, str]) -> str:
    return f"""
Transformation plan:
operation: {plan.get("op", "")}
visible material: {plan.get("seen", "")}
background material: {plan.get("dim", "")}
pressure material: {plan.get("weight", "")}
source relation: {plan.get("relation", "")}

Material use:
- The visible material must appear in the artwork text.
- The background material should affect what fades, recedes, waits, or becomes quieter.
- The pressure material should affect tension, weight, or incompletion.
- Transform the material. Do not simply paste it into a repeated template.
"""


def build_source(req: gen_req) -> str:
    pal = build_mem_palette(req)
    parts = split_mem_parts(req)
    plan = choose_shift_plan(req, parts, pal)

    lines = [
        "Stage concept: " + stage_concept(req.stage)
    ]

    if pal["fragments"]:
        lines.append("Original fragments: " + pal["fragments"])

    if pal["outline"]:
        lines.append("Event outline: " + pal["outline"])

    if pal["reason"]:
        lines.append("Possible cause: " + pal["reason"])

    if pal["shift"]:
        lines.append("Possible adjustment: " + pal["shift"])

    if pal["detail"]:
        lines.append("Repeated detail: " + pal["detail"])

    if pal["sense"]:
        lines.append("Sensory or emotional residue: " + pal["sense"])

    if pal["judge"]:
        lines.append("Judgement-like material: " + pal["judge"])

    if pal["question"]:
        lines.append("Concrete question: " + pal["question"])

    if pal["paused"]:
        lines.append("Paused version: " + pal["paused"])

    if pal["future"]:
        lines.append("Future direction: " + pal["future"])

    lines.append("Fragment pool objects: " + ", ".join(parts.get("objects", [])[:10]))
    lines.append("Fragment pool actions: " + ", ".join(parts.get("actions", [])[:10]))
    lines.append("Fragment pool emotions: " + ", ".join(parts.get("emotions", [])[:10]))
    lines.append("Fragment pool temporal traces: " + ", ".join(parts.get("time", [])[:10]))
    lines.append("Fragment pool judgement traces: " + ", ".join(parts.get("judge", [])[:10]))
    lines.append("Fragment pool unfinished traces: " + ", ".join(parts.get("open", [])[:10]))
    lines.append("Fragment pool details: " + ", ".join(parts.get("details", [])[:10]))
    lines.append("Fragment pool remaining: " + ", ".join(parts.get("rest", [])[:12]))

    lines.append(plan_text(plan))

    if req.selected_detail_type:
        lines.append("Detail type: " + req.selected_detail_type)

    if req.selected_detail_risk:
        lines.append("Stickiness risk: " + req.selected_detail_risk)

    if req.selected_detail_reason:
        lines.append("Why it may become sticky: " + req.selected_detail_reason)

    action_hint = loop_action(req)

    if action_hint:
        lines.append("Current interaction action: " + action_hint)

    if pal["recent"]:
        lines.append("Recent viewer material: " + pal["recent"])

    if pal["echoes"] and pal["echoes"] != "None":
        lines.append("Recent echoes to avoid repeating: " + pal["echoes"])

    return "\n".join(lines)


def stage_concept(stage: int) -> str:
    concepts = {
        1: (
            "Stage 1: fragmented remembering. "
            "The material is incomplete, sensory, open, and not yet explained."
        ),
        2: (
            "Stage 2: reasonable reflection. "
            "The material is organised into a temporary event outline. "
            "It remains adjustable and event-level."
        ),
        3: (
            "Stage 3: sliding toward rumination. "
            "One detail, cause, object, or sensory trace starts to gain weight. "
            "Other information becomes quieter."
        ),
        4: (
            "Stage 4: rumination loop. "
            "The same material is repeatedly reconstructed, compared, omitted, compressed, and distorted. "
            "The output should feel automatic, sticky, and difficult to exit."
        ),
        5: (
            "Stage 5: interruption. "
            "The loop pauses. The version is recognised as made, partial, enlarged, or reconstructed."
        ),
        6: (
            "Stage 6: reasonable reflection returns. "
            "The material is reweighted. Judgement moves back into concrete event analysis."
        ),
        7: (
            "Stage 7: memory exit. "
            "The memory becomes low-weight experience. It stays available but no longer central."
        )
    }

    return concepts.get(stage, "The echo should stay close to the viewer's material.")


def gen_by_model(req: gen_req, source_text: str) -> str:
    if model is None or tokenizer is None:
        return fallback_gen(req)

    prompt = build_prompt(req, source_text)

    try:
        messages = [
            {
                "role": "system",
                "content": (
                    "You are an English interface text generator for an interactive artwork. "
                    "Only output the final artwork text. "
                    "Do not output reasoning. "
                    "Do not output <think>. "
                    "Do not output system, user, or assistant. "
                    "Do not explain the task. "
                    "Do not give psychological advice. "
                    "Do not use project-description language. "
                    "Do not output Chinese. "
                    "Always stay close to the viewer's concrete material."
                )
            },
            {
                "role": "user",
                "content": prompt
            }
        ]

        if hasattr(tokenizer, "apply_chat_template"):
            try:
                model_input = tokenizer.apply_chat_template(
                    messages,
                    tokenize=False,
                    add_generation_prompt=True,
                    enable_thinking=False
                )
            except TypeError:
                model_input = tokenizer.apply_chat_template(
                    messages,
                    tokenize=False,
                    add_generation_prompt=True
                )
        else:
            model_input = prompt

        inputs = tokenizer(
            model_input,
            return_tensors="pt"
        )

        if device == "cuda":
            inputs = {k: v.to(model.device) for k, v in inputs.items()}

        with torch.no_grad():
            outputs = model.generate(
                **inputs,
                max_new_tokens=token_limit(req.stage),
                do_sample=True,
                temperature=temp_for(req.stage),
                top_p=top_p_for(req.stage),
                top_k=top_k_for(req.stage),
                repetition_penalty=rep_penalty_for(req.stage),
                no_repeat_ngram_size=3 if req.stage == 4 else 0,
                pad_token_id=tokenizer.eos_token_id
            )

        gen_ids = outputs[0][inputs["input_ids"].shape[-1]:]
        decoded = tokenizer.decode(gen_ids, skip_special_tokens=True)
        decoded = clean_out(decoded)

        if bad_out(decoded):
            return fallback_gen(req)

        return decoded

    except Exception as e:
        print("Model generation failed. Using fallback:", e)
        return fallback_gen(req)


def build_prompt(req: gen_req, source_text: str) -> str:
    stage = req.stage
    count = req.generation_count or 0
    loop = req.loop_intensity or 0.0

    pal = build_mem_palette(req)
    parts = split_mem_parts(req)
    plan = choose_shift_plan(req, parts, pal)
    plan_block = plan_text(plan)

    fragments = pal["fragments"] or "unformed fragments"
    outline = pal["outline"] or fragments
    reason = pal["reason"] or "an uncertain cause"
    shift = pal["shift"] or "a possible adjustment"
    detail = pal["detail"] or mem_anchor(req)
    sense = pal["sense"] or fragments
    judge = pal["judge"] or ""
    question = pal["question"] or ""
    paused = pal["paused"] or ""
    future = pal["future"] or req.user_text or "what comes next"
    echoes = pal["echoes"] or "None"

    common_rules = f"""
Only output final English artwork text.
Do not output explanation, labels, source notes, reasoning, or Chinese.
Do not mention "viewer", "prompt", "backend", "dataset", or "model".
Do not give therapy advice.
Use concrete material from the input.
Avoid generic phrases like "this memory", "this detail", or "the event" unless attached to specific material.
Do not sound like a report, diagnosis, or mechanism description.

{stage_lang_rules(stage)}

{stage_avoid_rules(stage)}

{stage_shape(stage)}

Vary sentence structure:
- Sometimes start with an image.
- Sometimes start with what has been omitted.
- Sometimes start with a cause.
- Sometimes start with a contradiction.
- Sometimes start with a small action.
- Sometimes start with a sensory object.
- Sometimes start with a failed correction.
- Sometimes start with a pause.

Avoid overusing these openings:
- X begins to...
- X remains...
- X moves...
- X becomes...
- X returns...
- It no longer...
- It still...
"""

    if stage == 1:
        return f"""
{common_rules}

Stage 1 material palette:
- Fragments: {fragments}
- Sensory / emotional residue: {sense}

Generation method:
Break the material into sensory traces, unfinished images, small phrases, or emotional temperature.
Do not explain why it happened.
Do not organise it into a cause.
Do not judge the self.
Let the fragments stay separate.

{plan_block}

Available material:
{source_text}
"""

    if stage == 2:
        return f"""
{common_rules}

Stage 2 material palette:
- Original fragments: {fragments}
- Event outline: {outline}
- Possible cause: {reason}
- Possible adjustment: {shift}

Generation method:
Use at least two concrete materials.
Connect them lightly into an event outline.
Keep the explanation temporary.
The text may show cause, process, or adjustment, but should not become identity judgement.

{plan_block}

Available material:
{source_text}
"""

    if stage == 3:
        return f"""
{common_rules}

Stage 3 material palette:
- Event outline: {outline}
- Repeated detail: {detail}
- Detail type: {req.selected_detail_type}
- Stickiness risk: {req.selected_detail_risk}
- Reason for drift: {req.selected_detail_reason}
- Possible adjustment: {shift}
- Sensory residue: {sense}

Generation method:
Make one material gain more force than the surrounding material.
Do not always centre the selected detail; sometimes centre the cause, adjustment, object, or sensory residue.
Let one concrete material begin to overshadow the outline.
The text may show a small drift toward self-evaluation, but should not become a full identity judgement yet.

{plan_block}

Available material:
{source_text}
"""

    if stage == 4:
        version = loop_ver(count, loop)
        action_hint = loop_action(req)

        return f"""
{common_rules}

Stage 4: rumination loop.
Generate Version {version}.

Current action:
{action_hint}

Recent outputs to avoid:
{echoes}

Transformation options:
1. Compress fragments into one repeated point.
2. Replace the original material with a sharper reconstructed version.
3. Turn the possible cause into something that still needs explaining.
4. Let the adjustment become a new unfinished demand.
5. Let sensory residue pull the memory back.
6. Let comparison create another need to confirm.
7. Let a local action begin to sound like self-judgement.
8. Let the attempt to stop become part of the loop.
9. Let omitted material press behind the visible material.
10. Let an almost-answer reopen.

Strict Stage 4 requirements:
- Use at least two concrete materials.
- Use the transformation plan.
- Do not let every version centre on the same selected detail.
- Sometimes centre on the cause, adjustment, sensory object, deadline, screen, unfinished part, or action.
- Do not solve, comfort, or exit.
- Leave incompletion, comparison, or questioning.
- The text should feel automatic and sticky.
- It can become less poetic and more trapped than the other stages.

{plan_block}

Available material:
{source_text}
"""

    if stage == 5:
        return f"""
{common_rules}

Stage 5 material palette:
- Paused version: {paused}
- Repeated detail: {detail}
- Identified type: {req.identified_type}
- Concrete question: {question}

Generation method:
Do not create a new rumination version.
Name the paused version as partial, made, enlarged, or reconstructed.
If there is a concrete question, show that the judgement has narrowed back into one visible question.
Use stillness, surface, seam, edge, held breath, smallness, and quiet naming.
The poetry should feel restrained but present.

{plan_block}

Available material:
{source_text}
"""

    if stage == 6:
        return f"""
{common_rules}

Stage 6 material palette:
- Concrete question: {question}
- Repeated detail: {detail}
- Event outline: {outline}
- Usable material: {req.reasonable_material}
- Judgement-like material: {judge}
- Boundary: {req.reflection_boundary}

Generation method:
Separate concrete material from enlarged judgement.
Keep what is usable.
Lower the weight of the repeated version.
Move from abstract self-evaluation back to event-level reflection.
Use spatial and weight language.
Let the poetry become warmer and more open than Stage 5.

{plan_block}

Available material:
{source_text}
"""

    if stage == 7:
        return f"""
{common_rules}

Stage 7 material palette:
- Usable material: {req.reasonable_material or question or outline}
- Repeated detail: {detail}
- Future direction: {future}
- Boundary: {req.reflection_boundary}

Generation method:
Turn the memory into low-weight experience.
Do not erase it.
Let it remain available but no longer central.
Use one concrete piece from the material and one future-facing movement.
Use distance, background, small light, open room, edge, horizon, quiet trace, and next step.
This stage should be the most poetic, spacious, and able to leave.

{plan_block}

Available material:
{source_text}
"""

    return f"""
{common_rules}

{plan_block}

Available material:
{source_text}
"""

def fallback_gen(req: gen_req) -> str:
    stage = req.stage
    pal = build_mem_palette(req)
    parts = split_mem_parts(req)
    plan = choose_shift_plan(req, parts, pal)

    seen = mem_phrase(plan.get("seen", ""), 80) or fallback_mat(req)
    dim = mem_phrase(plan.get("dim", ""), 80)
    weight = mem_phrase(plan.get("weight", ""), 80)

    fragments = pal["fragments"] or "a few fragments"
    outline = pal["outline"] or fragments
    reason = pal["reason"] or "an uncertain cause"
    shift = pal["shift"] or "a possible adjustment"
    detail = pal["detail"] or seen or "one detail"
    sense = pal["sense"] or seen
    question = pal["question"] or ""
    paused = pal["paused"] or ""
    future = pal["future"] or "what comes next"

    if stage == 1:
        lines = [
            f'{seen} before explanation.\n{dim or fragments} stays nearby, still unarranged.',
            f'Only this first: {seen}.\nThen {dim or sense}, unfinished and low in the room.',
            f'{seen} does not connect yet.\n{dim or fragments} hangs beside it, closer to a trace than a sentence.',
            f'Before the event is clear: {seen}.\nThe rest breaks into small floating parts.',
            f'{seen} / {dim or sense}.\nNo cause yet, only a place where memory has touched the surface.'
        ]

        return choose_variant(lines, req)

    if stage == 2:
        lines = [
            f'{seen} gathers the scattered parts into a light outline.\n{weight or reason} touches one edge, but not the whole shape.',
            f'First, {seen}; then a loose thread toward {dim or outline}.\nThe connection helps, but it stays movable.',
            f'{shift} gives {seen} one possible direction.\nIt does not turn the event into a verdict.',
            f'Between {seen} and {weight or reason}, a temporary shape appears.\nIt can still be revised.',
            f'{seen} is placed softly inside {outline}.\nNothing here needs to decide the whole self.'
        ]

        return choose_variant(lines, req)

    if stage == 3:
        lines = [
            f'{outline} is wider than this.\nBut {seen} grows brighter and holds the eye there.',
            f'Around {seen}, the rest becomes quieter.\n{dim or shift} is still present, but less reachable.',
            f'Not the whole event, only {seen}.\nYet the thought begins to use it as an entrance.',
            f'{sense} brings {seen} back before the explanation arrives.\nThen {weight or detail} feels harder to put down.',
            f'{reason} should have stayed one possible cause.\nInstead, it starts gathering around {seen}.',
            f'{dim or outline} begins to dim.\n{seen} takes the front of the frame, with {weight or "a small judgement"} behind it.'
        ]

        return choose_variant(lines, req)

    if stage == 4:
        return loop_fallback(req)

    if stage == 5:
        if question:
            lines = [
                f'The paused version narrows into one question:\n{question}.\nIt no longer has to speak as the whole self.',
                f'What looked like a final judgement is held still.\nInside it, {question} becomes the visible edge.',
                f'{question} is not the whole truth.\nIt is the small place where the version can finally be seen.',
                f'The loop pauses around {question}.\nFor a moment, the sentence shows its seams.'
            ]

            return choose_variant(lines, req)

        lines = [
            f'The version around {paused or seen} is held still.\nIt looks less like fact, more like something made.',
            f'{seen} is not removed.\nIt is named before it can continue.',
            f'The loop grows quiet on {paused or seen}.\nThis version can be seen without being obeyed.',
            f'{seen} appears as one made shape.\n{dim or outline} remains nearby, no longer pulled into the loop.',
            f'The surface of {seen} stops moving.\nA small seam becomes visible there.'
        ]

        return choose_variant(lines, req)

    if stage == 6:
        lines = [
            f'{seen} is placed back inside {outline}.\nIt can stay there without explaining the whole person.',
            f'{question or seen} remains visible.\nIts voice softens; the event becomes movable again.',
            f'{shift} can be kept as material.\nThe returning judgement steps back from the centre.',
            f'{reason} is allowed to stay uncertain.\nIt does not need to grow into a total judgement.',
            f'This part can stay: {seen}.\n{weight or "the judgement around it"} does not have to become a verdict.',
            f'The room opens around {seen} again.\nWhat was heavy becomes one object among others.',
            f'{seen} is carried forward, but not as proof.\nIt becomes a tool with a softer edge.'
        ]

        return choose_variant(lines, req)

    if stage == 7:
        lines = [
            f'{question or seen} is folded into experience.\nIt remains, but no longer stands at the centre.',
            f'{seen} drifts toward the background.\nAttention can begin to face {future}.',
            f'{outline} does not disappear.\nIt becomes background information rather than a loop to continue.',
            f'{shift} stays as a small reminder.\nIt no longer needs to prove anything about the whole self.',
            f'The memory keeps one quiet trace of {seen}.\nThe rest of the frame opens again.',
            f'{seen} becomes a small light at the edge of the room.\nBeyond it, {future} can begin.',
            f'The trace is saved, then allowed to grow distant.\nWhat comes next has more space around it.'
        ]

        return choose_variant(lines, req)

    return f'{seen} remains visible.\nIt has not settled into one meaning yet.'


def loop_fallback(req: gen_req) -> str:
    pal = build_mem_palette(req)
    parts = split_mem_parts(req)
    plan = choose_shift_plan(req, parts, pal)

    seen = mem_phrase(plan.get("seen", ""), 90) or fallback_mat(req)
    dim = mem_phrase(plan.get("dim", ""), 90) or "the softer parts"
    weight = mem_phrase(plan.get("weight", ""), 90) or "the unfinished judgement"

    fragments = pal["fragments"] or "the original fragments"
    outline = pal["outline"] or fragments
    reason = pal["reason"] or "the possible cause"
    shift = pal["shift"] or "the possible adjustment"
    detail = pal["detail"] or seen
    sense = pal["sense"] or seen

    count = req.generation_count or 0
    loop = req.loop_intensity or 0.0
    version = loop_ver(count, loop)
    action = loop_action(req)

    if "original echo" in action or "another echo" in action:
        return loop_compare_fallback(
            req=req,
            version=version,
            seen=seen,
            dim=dim,
            weight=weight,
            detail=detail,
            outline=outline,
            reason=reason,
            shift=shift
        )

    if "stop" in action.lower():
        return loop_stop_fallback(
            req=req,
            version=version,
            seen=seen,
            dim=dim,
            weight=weight,
            detail=detail,
            outline=outline,
            reason=reason,
            sense=sense
        )

    early = [
        f'Version {version}\n{seen} appears first, before the explanation catches up.\n{dim} folds back behind it,\nand the thought has not closed yet.',
        f'Version {version}\nIt was only {seen} inside {outline}.\nBut {weight} makes it return,\nslightly sharper than before.',
        f'Version {version}\n{dim} changes the order of the memory.\nWhat should have stayed small gathers around {seen},\nthen points back to {detail}.',
        f'Version {version}\nBefore {outline} becomes clear, {sense} arrives first.\nThen {seen} attaches itself to {reason},\nleaving the explanation half-closed.',
        f'Version {version}\nThere is a small gap between {reason} and {outline}.\n{weight} slips into that gap,\npretending to make the event easier to hold.'
    ]

    middle = [
        f'Version {version}\n{shift} should have opened a next step.\nInstead, {seen} becomes another measurement,\nand {weight} waits behind it.',
        f'Version {version}\n{seen}, {dim}, {weight}.\nThey do not explain the event,\nbut together they make {detail} harder to leave.',
        f'Version {version}\nThe memory removes the softer parts of {outline}.\nIt keeps {seen} and {weight},\nthen calls that clarity.',
        f'Version {version}\nA better version seems near.\nThen {shift} turns into another requirement,\nand {seen} stays where the exit should be.',
        f'Version {version}\nThe explanation changes shape.\n{reason} becomes quieter,\nbut {seen} becomes more exacting.'
    ]

    late = [
        f'Version {version}\nBy now, the thought does not need the whole event.\n{seen} is enough,\nand {weight} begins to speak for more than it should.',
        f'Version {version}\n{dim} and {weight} join together.\nThe loop calls it reflection,\nbut it keeps measuring the self through {seen}.',
        f'Version {version}\nThe original outline is almost gone.\n{detail}, {seen}, {weight} remain,\narranged like evidence that cannot finish.',
        f'Version {version}\n{shift} is no longer a direction.\nIt becomes a measurement,\nand the measurement keeps finding the self unfinished.',
        f'Version {version}\nThe memory has other rooms.\nBut this version opens only one door:\n{seen}, then {reason}, then the same question again.'
    ]

    if loop < 0.35:
        return choose_variant(early, req)

    if loop < 0.72:
        return choose_variant(middle, req)

    return choose_variant(late, req)


def loop_compare_fallback(
    req: gen_req,
    version: str,
    seen: str,
    dim: str,
    weight: str,
    detail: str,
    outline: str,
    reason: str,
    shift: str
) -> str:
    source = (
        (req.recovery_action or "")
        + " "
        + (req.user_text or "")
        + " "
        + hist_sum(req.history or [])
    )

    if (
        "another echo" in source.lower()
        or "choose version b" in source.lower()
        or "stage4_compare_b" in source.lower()
        or "version b" in source.lower()
    ):
        current_echo = "another echo"
        other_echo = "the original echo"
    else:
        current_echo = "the original echo"
        other_echo = "another echo"

    loop = req.loop_intensity or 0.0

    early = [
        f'Version {version}\nThrough {current_echo}, {seen} looks slightly closer to {outline}.\nBut {other_echo} keeps {dim} open behind it.',
        f'Version {version}\nThe choice seems small.\nOne echo holds {reason}; the other keeps {seen} nearby.\nNeither lets {detail} rest.',
        f'Version {version}\n{current_echo} is not chosen like an answer.\nIt is checked like a surface,\nwaiting to see whether {seen} reflects back more clearly.'
    ]

    middle = [
        f'Version {version}\n{current_echo} temporarily takes over.\nBut {reason} does not become stable;\nit only turns around {detail} from another angle.',
        f'Version {version}\nThe two echoes almost touch.\nTheir difference becomes smaller,\nwhile {weight} becomes harder to leave.',
        f'Version {version}\n{shift} changes depending on which echo is approached.\nThat change feels important,\nso comparison starts again.'
    ]

    late = [
        f'Version {version}\n{current_echo} is kept, and {other_echo} remains.\nTogether they make {seen} feel even more necessary.',
        f'Version {version}\nComparison no longer helps understanding.\n{current_echo} and {other_echo} rotate around {seen},\nas if the safest wording is still missing.',
        f'Version {version}\n{outline} is compressed into comparison.\nMostly {weight} remains,\nand the thought that one better version could finally make it safe.'
    ]

    if loop < 0.35:
        return choose_variant(early, req)

    if loop < 0.72:
        return choose_variant(middle, req)

    return choose_variant(late, req)


def loop_stop_fallback(
    req: gen_req,
    version: str,
    seen: str,
    dim: str,
    weight: str,
    detail: str,
    outline: str,
    reason: str,
    sense: str
) -> str:
    loop = req.loop_intensity or 0.0

    early = [
        f'Version {version}\nThe stop is attempted before {outline} settles.\nFor one moment there is quiet,\nthen {seen} uses the quiet as another entrance.',
        f'Version {version}\nStopping leaves a mark.\n{sense} finds that mark first,\nand {detail} follows it back in.',
        f'Version {version}\nIt almost pauses.\nBut {reason} is still unfinished,\nso {weight} comes back as the place to check.'
    ]

    middle = [
        f'Version {version}\nThe failed stop is remembered.\nFailure itself joins {seen},\nmaking the memory harder to leave.',
        f'Version {version}\nStopping does not create an exit.\nInstead, it becomes the next reason to return to {detail}.',
        f'Version {version}\nThe pause does not cut the loop.\nIt only makes {dim} feel more unexplained.'
    ]

    late = [
        f'Version {version}\nStopping becomes part of the loop.\nIt does not cut {detail};\nit only lets the same question return in a lower voice.',
        f'Version {version}\nThe more it is asked to stop here,\nthe more {weight} feels like unfinished judgement,\nslow, repeated, unable to exit.',
        f'Version {version}\nThe wish to stop is preserved.\nBut it does not move {outline} away;\nit makes {seen} return more clearly.'
    ]

    if loop < 0.35:
        return choose_variant(early, req)

    if loop < 0.72:
        return choose_variant(middle, req)

    return choose_variant(late, req)


def loop_action(req: gen_req) -> str:
    if req.stage != 4:
        return ""

    action = (req.recovery_action or "").lower()
    text = req.user_text or ""
    recent = ""

    if req.history:
        for item in req.history[-4:]:
            recent += " " + (item.viewer_material or "")
            recent += " " + (item.system_output or "")

    source = (action + " " + text + " " + recent).lower()

    if (
        "stage4_compare_a" in source
        or "choose version a" in source
        or "version a" in source
        or "approach the original echo" in source
        or "original echo" in source
    ):
        return "The viewer approaches the original echo again, checking whether this wording is closer to the original event."

    if (
        "stage4_compare_b" in source
        or "choose version b" in source
        or "version b" in source
        or "approach another echo" in source
        or "another echo" in source
    ):
        return "The viewer approaches another echo from a different side, checking whether another wording might be more accurate."

    if (
        "stage4_try_stop" in source
        or "try to stop" in source
        or "stop attempt" in source
        or "stop failed" in source
        or "let it stop here" in source
    ):
        return "The viewer tries to stop the echo, but the attempt to stop is also recorded into the loop."

    return "The automatic return continues, letting the same material surface again."


def loop_ver(count: int, loop: float) -> str:
    numbers = [1, 2, 3, 7, 11, 17, 21, 26, 34, 42, 47]
    pressure_index = int(count + loop * 6)

    if pressure_index < len(numbers):
        return f"{numbers[pressure_index]:02d}"

    extra = pressure_index - len(numbers) + 1
    next_number = 47 + extra

    return f"{next_number:02d}"


def merge_cand_source(req: cand_req) -> str:
    parts = []

    if req.text and req.text.strip():
        parts.append(req.text.strip())

    if req.fragments:
        clean_fragments = [
            x.strip()
            for x in req.fragments
            if x and x.strip()
        ]

        if clean_fragments:
            parts.append(" / ".join(clean_fragments))

    if req.history:
        for item in req.history[-6:]:
            text = item.viewer_material or item.system_output or item.selected_detail or ""
            text = plain(text)
            text = strip_think(text)

            if text and not bad_out(text):
                parts.append(text)

    return ". ".join(parts)


def extract_cands(text: str) -> list[dict[str, str]]:
    text = text or ""
    candidates = []

    rules = [
        {
            "type": "self-judgement",
            "risk": "high stickiness",
            "reason": "It has already turned the event into a judgement about the self.",
            "shift_direction": "event → identity judgement",
            "patterns": [
                r"I.{0,24}(bad|not good enough|failed|wrong|useless|a failure|not capable|terrible)",
                r"I always.{0,30}(feel|think).{0,30}(bad|not good enough|failed|wrong|useless)",
                r"is it.{0,24}(me|my fault).{0,24}(not good enough|wrong|bad|failed)"
            ]
        },
        {
            "type": "other's response",
            "risk": "medium stickiness",
            "reason": "The response of another person can easily be completed into a self-explanation.",
            "shift_direction": "other's response → self-explanation",
            "patterns": [
                r"(teacher|friend|classmate|someone|he|she|they).{0,28}(said nothing|did not respond|no reply|silent|looked at me|cold tone|cold reply)",
                r"(no response|no reply|silence|cold tone|look).{0,28}"
            ]
        },
        {
            "type": "event detail",
            "risk": "low stickiness",
            "reason": "It still remains at the level of a concrete event.",
            "shift_direction": "event detail → repeated checking",
            "patterns": [
                r"(late|forgot|mistake|wrong|missed|unfinished|not finished|too late|deadline).{0,28}",
                r".{0,18}(homework|submission|presentation|reply|deadline|appointment|prompt|document|dataset).{0,18}"
            ]
        },
        {
            "type": "pause / blank",
            "risk": "medium stickiness",
            "reason": "A blank space can easily be questioned again and again.",
            "shift_direction": "blank space → over-completion",
            "patterns": [
                r"(pause|stuck|unfinished sentence|blank|hesitation|interrupted).{0,28}",
                r".{0,18}(not explained|not clear|did not get to say).{0,18}"
            ]
        },
        {
            "type": "error / mistake",
            "risk": "high stickiness",
            "reason": "A local mistake can easily expand into a total negation.",
            "shift_direction": "local mistake → total negation",
            "patterns": [
                r".{0,18}(error|mistake|failed|messed up|not handled well|not accurate|gap).{0,24}"
            ]
        },
        {
            "type": "sensory residue",
            "risk": "low stickiness",
            "reason": "It remains closer to the sensory level.",
            "shift_direction": "sensory residue → emotional recall",
            "patterns": [
                r".{0,18}(sound|light|air|cold|heartbeat|numb|tight|image|look|tone|screen|room).{0,18}"
            ]
        }
    ]

    for rule in rules:
        for pattern in rule["patterns"]:
            matches = re.finditer(pattern, text, flags=re.IGNORECASE)

            for match in matches:
                phrase = clean_cand(match.group(0))

                if len(phrase) < 2:
                    continue

                if cand_exists(candidates, phrase):
                    continue

                candidates.append({
                    "text": phrase,
                    "type": rule["type"],
                    "risk": rule["risk"],
                    "reason": rule["reason"],
                    "shift_direction": rule["shift_direction"]
                })

    if len(candidates) < 3:
        words = word_fallbacks(text)

        for word in words:
            if cand_exists(candidates, word):
                continue

            detail_type = guess_detail(word)

            candidates.append({
                "text": word,
                "type": detail_type,
                "risk": risk_for(detail_type),
                "reason": reason_for(detail_type),
                "shift_direction": shift_for(detail_type)
            })

            if len(candidates) >= 3:
                break

    candidates.sort(
        key=lambda x: (
            risk_value(x.get("risk", "")),
            len(x.get("text", ""))
        ),
        reverse=True
    )

    return candidates[:3]


def default_cands(req: cand_req) -> list[dict[str, str]]:
    source_items = []

    if req.fragments:
        source_items.extend([
            x for x in req.fragments
            if x and x.strip()
        ])

    if req.text:
        source_items.extend(word_fallbacks(req.text))

    if req.history:
        for item in req.history[-3:]:
            if item.selected_detail:
                source_items.append(item.selected_detail)
            elif item.viewer_material:
                source_items.append(item.viewer_material)

    source_items = [
        clean_cand(x)
        for x in source_items
        if clean_cand(x)
    ]

    if not source_items:
        source_items = [
            "unfinished part",
            "that detail",
            "unclear feeling"
        ]

    candidates = []

    for item in source_items:
        detail_type = guess_detail(item)

        candidates.append({
            "text": short(item, 34),
            "type": detail_type,
            "risk": risk_for(detail_type),
            "reason": reason_for(detail_type),
            "shift_direction": shift_for(detail_type)
        })

        if len(candidates) >= 3:
            break

    while len(candidates) < 3:
        candidates.append({
            "text": "unfinished part",
            "type": "unfinished part",
            "risk": "medium stickiness",
            "reason": "An unfinished part can easily be returned to by the automatic system.",
            "shift_direction": "unfinished → continued questioning"
        })

    return candidates[:3]


def word_fallbacks(text: str) -> list[str]:
    text = plain(text)
    text = re.sub(r"[，。！？；：,.!?;:/\n]", " ", text)
    parts = [
        x.strip()
        for x in text.split(" ")
        if len(x.strip()) >= 2
    ]

    stop_words = {
        "just", "then", "but", "because", "so", "feel", "felt", "always",
        "one", "this", "that", "myself", "what", "when", "maybe", "already",
        "still", "no", "not", "can", "need", "the", "and", "for", "with",
        "from", "into", "about", "there", "here", "event", "memory", "detail",
        "none", "yes"
    }

    results = []

    for word in parts:
        lower_word = word.lower()

        if lower_word in stop_words:
            continue

        word = short(word, 34)

        if word not in results:
            results.append(word)

        if len(results) >= 10:
            break

    return results


def guess_detail(word: str) -> str:
    lower = word.lower()

    if "i" in lower and any(x in lower for x in [
        "bad",
        "not good",
        "failed",
        "wrong",
        "problem",
        "terrible"
    ]):
        return "self-judgement"

    if any(x in lower for x in [
        "said",
        "reply",
        "teacher",
        "someone",
        "friend",
        "classmate",
        "silent"
    ]):
        return "other's response"

    if any(x in lower for x in [
        "pause",
        "stuck",
        "blank",
        "hesitation",
        "unclear"
    ]):
        return "pause / blank"

    if any(x in lower for x in [
        "mistake",
        "failed",
        "problem",
        "error",
        "messed",
        "gap"
    ]):
        return "error / mistake"

    if any(x in lower for x in [
        "late",
        "forgot",
        "submit",
        "deadline",
        "too late",
        "prompt",
        "dataset",
        "document"
    ]):
        return "event detail"

    if any(x in lower for x in [
        "sound",
        "look",
        "tone",
        "image",
        "light",
        "air",
        "screen",
        "room"
    ]):
        return "sensory residue"

    return "detail"


def risk_for(detail_type: str) -> str:
    if detail_type in ["self-judgement", "error / mistake"]:
        return "high stickiness"

    if detail_type in ["other's response", "pause / blank", "unfinished part"]:
        return "medium stickiness"

    return "low stickiness"


def reason_for(detail_type: str) -> str:
    if detail_type == "self-judgement":
        return "It has already shifted from event to identity judgement."

    if detail_type == "error / mistake":
        return "A local mistake can easily expand into a total negation."

    if detail_type == "other's response":
        return "Another person's response can easily be completed into self-explanation."

    if detail_type == "pause / blank":
        return "A blank space can easily be questioned repeatedly."

    if detail_type == "sensory residue":
        return "It still remains close to the sensory level."

    if detail_type == "event detail":
        return "It still remains at the level of a concrete event."

    return "It may become a place where attention repeatedly stays."


def shift_for(detail_type: str) -> str:
    if detail_type == "self-judgement":
        return "event → identity judgement"

    if detail_type == "error / mistake":
        return "local mistake → total negation"

    if detail_type == "other's response":
        return "other's response → self-explanation"

    if detail_type == "pause / blank":
        return "blank space → over-completion"

    if detail_type == "sensory residue":
        return "sensory residue → emotional recall"

    if detail_type == "event detail":
        return "event detail → repeated checking"

    return "detail → whole"


def risk_value(risk: str) -> int:
    if risk == "high stickiness":
        return 3

    if risk == "medium stickiness":
        return 2

    return 1


def cand_exists(candidates: list[dict[str, str]], phrase: str) -> bool:
    return any(
        item.get("text") == phrase
        for item in candidates
    )


def clean_cand(text: str) -> str:
    text = plain(text)
    text = re.sub(r"[，。！？；：,.!?;:/\n]", "", text)
    text = re.sub(
        r"^(then|but|because|so|just|later|at that time)\s+",
        "",
        text,
        flags=re.IGNORECASE
    )
    text = text.strip()

    return short(text, 42)


def recent_view(history: list[mem_item]) -> str:
    if not history:
        return ""

    materials = []

    for item in history[-10:]:
        text = item.viewer_material or item.selected_detail or ""
        text = plain(text)
        text = drop_labels(text)

        if text and not bad_out(text):
            materials.append(short(text, 100))

    unique = []

    for material in materials:
        if material and material not in unique:
            unique.append(material)

    return " / ".join(unique[-5:])


def hist_sum(history: list[mem_item]) -> str:
    if not history:
        return ""

    recent = history[-6:]
    lines = []

    for item in recent:
        text = item.system_output or item.viewer_material or item.selected_detail or ""
        text = plain(text)
        text = strip_think(text)

        if text and not bad_out(text):
            lines.append(text)

    return " / ".join(lines[-4:])


def recent_echoes(history: list[mem_item], stage_filter: int = 4) -> str:
    if not history:
        return "None"

    outputs = []

    for item in history[-16:]:
        if item.stage != stage_filter:
            continue

        text = item.system_output or ""
        text = plain(text)
        text = strip_think(text)

        if text and not bad_out(text):
            outputs.append(short(text, 120))

    if not outputs:
        return "None"

    return " / ".join(outputs[-5:])


def mem_anchor(req: gen_req) -> str:
    candidates = []

    if req.selected_detail and req.selected_detail.strip():
        candidates.append(req.selected_detail.strip())

    if req.reasonable_material and req.reasonable_material.strip():
        candidates.append(req.reasonable_material.strip())

    if req.user_text and req.user_text.strip():
        cleaned = plain(req.user_text.strip())
        cleaned = drop_labels(cleaned)

        if cleaned:
            candidates.append(cleaned)

    if req.fragments:
        clean_fragments = [
            x.strip()
            for x in req.fragments
            if x and x.strip()
        ]

        if clean_fragments:
            candidates.append(" / ".join(clean_fragments[:5]))

    if req.history:
        for item in reversed(req.history[-8:]):
            if item.viewer_material and item.viewer_material.strip():
                cleaned = plain(item.viewer_material.strip())
                cleaned = drop_labels(cleaned)

                if cleaned:
                    candidates.append(cleaned)
                    break

            if item.selected_detail and item.selected_detail.strip():
                cleaned = plain(item.selected_detail.strip())
                cleaned = drop_labels(cleaned)

                if cleaned:
                    candidates.append(cleaned)
                    break

    for candidate in candidates:
        candidate = candidate.strip()

        if candidate:
            return short(candidate, 140)

    return "this memory"


def repair_anchor(req: gen_req, text: str) -> str:
    if not text:
        return text

    parts = split_mem_parts(req)
    pal = build_mem_palette(req)
    plan = choose_shift_plan(req, parts, pal)

    candidates = [
        plan.get("seen", ""),
        pal.get("detail", ""),
        pal.get("outline", ""),
        pal.get("fragments", ""),
        pal.get("question", ""),
        pal.get("reason", ""),
        pal.get("shift", ""),
        pal.get("sense", "")
    ]

    anchor = ""

    for candidate in candidates:
        if candidate and candidate.strip() and candidate != "this experience":
            anchor = mem_phrase(candidate, 50)
            break

    if not anchor:
        return text

    lower_text = text.lower()

    anchor_words = [
        w.strip(".,!?;:\"'()[]").lower()
        for w in re.split(r"[\s/]+", anchor)
        if len(w.strip(".,!?;:\"'()[]")) > 2
    ]

    if not anchor_words:
        return text

    overlap = sum(
        1 for word in anchor_words
        if word in lower_text
    )

    if overlap >= 1:
        return text

    return insert_anchor(req, text, anchor)


def insert_anchor(req: gen_req, text: str, anchor: str) -> str:
    lines = [
        line for line in text.split("\n")
        if line.strip()
    ]

    if not lines:
        return text

    if req.stage == 1:
        openings = [
            f'{anchor}, briefly visible.',
            f'Before explanation, {anchor}.',
            f'{anchor} stays loose near the surface.'
        ]

    elif req.stage == 2:
        openings = [
            f'{anchor} is placed lightly inside the outline.',
            f'Near {anchor}, the event becomes softly readable.',
            f'{anchor} connects, but not finally.'
        ]

    elif req.stage == 3:
        openings = [
            f'{anchor} comes forward before the rest can settle.',
            f'Something around {anchor} grows more visible.',
            f'The frame narrows toward {anchor}.'
        ]

    elif req.stage == 4:
        version = loop_ver(
            req.generation_count or 0,
            req.loop_intensity or 0.0
        )

        openings = [
            f'Version {version}\n{anchor} enters from another side.',
            f'Version {version}\nThe loop finds {anchor} again, but not in the same shape.',
            f'Version {version}\nWhat was scattered tightens around {anchor}.'
        ]

    elif req.stage == 5:
        openings = [
            f'{anchor} is held still as a made version.',
            f'{anchor} can be seen before it continues.',
            f'The version around {anchor} is named, not obeyed.'
        ]

    elif req.stage == 6:
        openings = [
            f'{anchor} remains, but with a softer voice.',
            f'{anchor} is placed back inside the event.',
            f'{anchor} stays as material, not verdict.'
        ]

    elif req.stage == 7:
        openings = [
            f'{anchor} becomes quiet background experience.',
            f'{anchor} remains as a small trace at the edge.',
            f'{anchor} drifts away from the centre.'
        ]

    else:
        openings = [
            f'{anchor} remains visible.'
        ]

    prefix = random.choice(openings)

    if req.stage == 4:
        return prefix + "\n" + "\n".join(lines[:4])

    return prefix + "\n" + "\n".join(lines[:3])


def find_judge(text: str) -> str:
    if not text:
        return ""

    patterns = [
        r"I.{0,50}(bad|not good enough|failed|wrong|useless|a failure|not capable|terrible|not accurate)",
        r"I always.{0,55}",
        r"my fault.{0,55}",
        r"not good enough.{0,55}",
        r"why.{0,50}(I|me|my)",
        r"what kind of person.{0,45}",
        r"whole person.{0,45}",
        r"self.{0,30}(judgement|evaluation|doubt)",
        r"(should|could).{0,35}(better|perfect|finished|accurate)"
    ]

    for pattern in patterns:
        match = re.search(pattern, text, flags=re.IGNORECASE)

        if match:
            return plain(match.group(0))

    return ""


def find_sense(text: str) -> str:
    if not text:
        return ""

    patterns = [
        r".{0,20}(screen|light|sound|air|cold|warm|bright|dark|tone|voice|look|silence|room|document|deadline).{0,36}",
        r".{0,20}(busy|tired|anxious|achievement|pressure|stuck|nervous|quiet|excited|afraid|heavy|alive).{0,36}",
        r".{0,20}(heart|hand|eye|face|body|breath|head|window|desk).{0,36}"
    ]

    for pattern in patterns:
        match = re.search(pattern, text, flags=re.IGNORECASE)

        if match:
            return plain(match.group(0))

    return ""


def read_label(text: str, label: str) -> str:
    if not text:
        return ""

    pattern = re.escape(label) + r"[:：](.*?)(?=\. [A-Z][A-Za-z ]{2,36}[:：]|$)"
    match = re.search(pattern, text, flags=re.DOTALL)

    if match:
        return short(plain(match.group(1)), 160)

    simple_pattern = re.escape(label) + r"[:：](.*?)(。|\.|$)"
    simple_match = re.search(simple_pattern, text)

    if simple_match:
        return short(plain(simple_match.group(1)), 160)

    return ""


def fallback_mat(req: gen_req) -> str:
    pal = build_mem_palette(req)

    for key in [
        "question",
        "detail",
        "outline",
        "fragments",
        "reason",
        "shift",
        "sense"
    ]:
        if pal.get(key):
            return short(pal[key], 70)

    if req.history:
        for item in reversed(req.history):
            text = item.viewer_material or item.selected_detail or item.system_output or ""
            text = plain(text)
            text = strip_think(text)

            if text and not bad_out(text):
                return short(text, 70)

    return "this experience"


def proc_params(req: gen_req) -> dict[str, float]:
    stage = req.stage
    loop = req.loop_intensity or 0.0

    presets = {
        1: {
            "amplification": 0.10,
            "omission": 0.10,
            "self_judgement": 0.00,
            "repetition": 0.00,
            "memory_weight": 1.00,
            "attention_scope": 1.00
        },
        2: {
            "amplification": 0.20,
            "omission": 0.18,
            "self_judgement": 0.08,
            "repetition": 0.10,
            "memory_weight": 1.00,
            "attention_scope": 0.86
        },
        3: {
            "amplification": 0.45,
            "omission": 0.40,
            "self_judgement": 0.32,
            "repetition": 0.45,
            "memory_weight": 1.00,
            "attention_scope": 0.42
        },
        4: {
            "amplification": min(1.0, 0.55 + loop * 0.42),
            "omission": min(1.0, 0.48 + loop * 0.45),
            "self_judgement": min(1.0, 0.38 + loop * 0.50),
            "repetition": min(1.0, 0.58 + loop * 0.42),
            "memory_weight": 1.00,
            "attention_scope": max(0.06, 0.62 - loop * 0.55)
        },
        5: {
            "amplification": 0.46,
            "omission": 0.42,
            "self_judgement": 0.34,
            "repetition": 0.28,
            "memory_weight": 0.70,
            "attention_scope": 0.58
        },
        6: {
            "amplification": 0.28,
            "omission": 0.24,
            "self_judgement": 0.16,
            "repetition": 0.16,
            "memory_weight": 0.50,
            "attention_scope": 0.86
        },
        7: {
            "amplification": 0.08,
            "omission": 0.08,
            "self_judgement": 0.03,
            "repetition": 0.03,
            "memory_weight": 0.20,
            "attention_scope": 1.00
        }
    }

    return presets.get(stage, presets[1])


def drop_labels(text: str) -> str:
    if not text:
        return ""

    labels = [
        "Selected detail:",
        "Viewer reflection:",
        "Initial reflection:",
        "Original material:",
        "Brief outline:",
        "Possible reason:",
        "Possible adjustment:",
        "Repeatedly returned detail:",
        "Detail type:",
        "Detail risk:",
        "Shift direction:",
        "Previous concrete reflection:",
        "Current paused version:",
        "Identified type:",
        "Concrete question:",
        "Still usable material:",
        "Memory reconstruction receded:",
        "Judgement version receded:",
        "Reflection boundary:",
        "Fragments:",
        "Keywords:",
        "Viewer anchor:",
        "Stage concept:",
        "Original fragments:",
        "Current fixed detail:",
        "Stickiness risk:",
        "Why it may become sticky:",
        "Usable material kept by viewer:",
        "Current interaction action:",
        "Recent viewer material:",
        "Recent echoes to avoid repeating:",
        "Existing echoes:",
        "Current action:",
        "Event outline:",
        "Possible cause:",
        "Sensory or emotional residue:",
        "Judgement-like material:",
        "Paused version:",
        "Future direction:",
        "Fragment pool objects:",
        "Fragment pool actions:",
        "Fragment pool emotions:",
        "Fragment pool temporal traces:",
        "Fragment pool judgement traces:",
        "Fragment pool unfinished traces:",
        "Fragment pool details:",
        "Fragment pool remaining:",
        "Transformation plan:",
        "operation:",
        "visible material:",
        "background material:",
        "pressure material:",
        "source relation:",
        "Material use:"
    ]

    for label in labels:
        text = text.replace(label, "")

    text = re.sub(r"\s+", " ", text)
    text = text.replace("none", "")
    text = text.replace("not rewritten", "")
    text = text.strip(" .:/")

    return text.strip()


def mem_phrase(material: str, max_len: int = 70) -> str:
    if not material:
        return ""

    text = plain(material)
    text = drop_labels(text)
    text = text.strip()

    if not text:
        return ""

    text = re.sub(r"\s+", " ", text)
    text = text.replace(" / ", ", ")

    if len(text) > max_len:
        text = text[: max_len - 3].rstrip() + "..."

    return text


def plain(text: str) -> str:
    if not text:
        return ""

    text = str(text)
    text = strip_think(text)
    text = re.sub(r"\s+", " ", text)

    prefixes = [
        "Original material:",
        "Brief outline:",
        "Possible reason:",
        "Possible adjustment:",
        "Selected detail:",
        "Viewer reflection:",
        "Current paused version:",
        "Identified type:",
        "Concrete question:",
        "Fragments:",
        "Keywords:",
        "Repeatedly approached detail:",
        "Repeatedly returned detail:",
        "Detail type:",
        "Detail risk:",
        "Stickiness risk:",
        "Reason for drift:",
        "Still usable material:",
        "Current action:",
        "Existing echoes:",
        "Viewer anchor:",
        "Stage concept:",
        "Original fragments:",
        "Current fixed detail:",
        "Why it may become sticky:",
        "Usable material kept by viewer:",
        "Current interaction action:",
        "Recent viewer material:",
        "Recent echoes to avoid repeating:",
        "Event outline:",
        "Possible cause:",
        "Sensory or emotional residue:",
        "Judgement-like material:",
        "Paused version:",
        "Future direction:",
        "Fragment pool objects:",
        "Fragment pool actions:",
        "Fragment pool emotions:",
        "Fragment pool temporal traces:",
        "Fragment pool judgement traces:",
        "Fragment pool unfinished traces:",
        "Fragment pool details:",
        "Fragment pool remaining:"
    ]

    for prefix in prefixes:
        text = text.replace(prefix, "")

    return text.strip()


def strip_think(text: str) -> str:
    if not text:
        return ""

    text = str(text)

    text = re.sub(
        r"<think>.*?</think>",
        "",
        text,
        flags=re.DOTALL | re.IGNORECASE
    )
    text = re.sub(
        r"<think>.*",
        "",
        text,
        flags=re.DOTALL | re.IGNORECASE
    )
    text = re.sub(
        r".*</think>",
        "",
        text,
        flags=re.DOTALL | re.IGNORECASE
    )

    return text.strip()


def clean_out(text: str) -> str:
    if not text:
        return ""

    text = str(text).strip()
    text = strip_think(text)

    text = text.replace("<|im_end|>", "")
    text = text.replace("<|endoftext|>", "")
    text = text.replace("<|im_start|>", "")

    markers = [
        "assistant",
        "Assistant",
        "ASSISTANT",
        "Output:",
        "Model output:",
        "Artwork text:"
    ]

    for marker in markers:
        if marker in text:
            text = text.split(marker)[-1].strip()

    remove_patterns = [
        r"^system\s*[:：]?",
        r"^user\s*[:：]?",
        r"^assistant\s*[:：]?",
        r"^model output\s*[:：]?",
        r"^output\s*[:：]?",
        r"^artwork text\s*[:：]?",
        r"stage\s*[:：].*",
        r"material\s*[:：].*",
        r"available material\s*[:：].*",
        r"current state\s*[:：].*",
        r"only output.*",
        r"generate.*",
        r"do not.*",
        r"focus\s*[:：].*",
        r"tone\s*[:：].*",
        r"direction\s*[:：].*",
        r"content direction\s*[:：].*",
    ]

    for pattern in remove_patterns:
        text = re.sub(
            pattern,
            "",
            text,
            flags=re.IGNORECASE
        ).strip()

    lines = [
        line.strip()
        for line in text.split("\n")
        if line.strip()
    ]

    clean_lines = []

    for line in lines:
        if bad_out(line):
            continue

        clean_lines.append(line)

    clean_lines = clean_lines[:6]

    return "\n".join(clean_lines).strip()


def has_cn(text: str) -> bool:
    if not text:
        return False

    return re.search(r"[\u4e00-\u9fff]", text) is not None


def bad_out(text: str) -> bool:
    if not text:
        return True

    if has_cn(text):
        return True

    bad_phrases = [
        "assistant",
        "the user asks",
        "i need",
        "according to the user",
        "according to the requirements",
        "need to ensure",
        "the theme is",
        "you are an interface text generator",
        "only output final artwork text",
        "do not output",
        "do not give psychological advice",
        "do not explain theory",
        "please only output",
        "please generate",
        "stage:",
        "current state:",
        "available material:",
        "tone:",
        "direction:",
        "content direction:",
        "focus:",
        "role",
        "strict material use",
        "transformation plan",
        "operation:",
        "visible material:",
        "background material:",
        "pressure material:",
        "source relation:",
        "material use:"
    ]

    lowered = text.lower()

    for phrase in bad_phrases:
        if phrase.lower() in lowered:
            return True

    return False


def temp_for(stage: int) -> float:
    if stage == 4:
        return 1.08

    if stage == 1:
        return 0.92

    if stage == 2:
        return 0.86

    if stage == 3:
        return 0.88

    if stage == 5:
        return 0.82

    if stage == 6:
        return 0.84

    if stage == 7:
        return 0.90

    return 0.86


def top_p_for(stage: int) -> float:
    if stage == 4:
        return 0.96

    if stage == 7:
        return 0.94

    if stage in [5, 6]:
        return 0.92

    return 0.91


def top_k_for(stage: int) -> int:
    if stage == 4:
        return 70

    if stage == 7:
        return 55

    if stage in [5, 6]:
        return 50

    return 45


def rep_penalty_for(stage: int) -> float:
    if stage == 4:
        return 1.30

    if stage == 7:
        return 1.12

    if stage in [5, 6]:
        return 1.16

    return 1.18


def token_limit(stage: int) -> int:
    if stage == 4:
        return 220

    if stage == 7:
        return 150

    if stage in [5, 6]:
        return 150

    return 130


def short(text: str, max_len: int) -> str:
    text = str(text).strip()

    if len(text) <= max_len:
        return text

    return text[: max_len - 3].rstrip() + "..."


def choose_variant(lines: list[str], req: gen_req) -> str:
    seed = (
        (req.generation_count or 0) * 17
        + req.stage * 31
        + int((req.loop_intensity or 0.0) * 100)
        + random.randint(0, 999)
    )

    return lines[seed % len(lines)]