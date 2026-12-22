# PrairieLearn OER Element: Sketch2Graph (photo import for pl-sketch)

This element was developed by Sam Hilkey and Zhe Sun in the STAR course at UC Berkeley (Fall 2026, Prof. Armando Fox). Go Bears! Please test the element carefully and understand its features and limitations before you use it in a course. It is provided as-is and is not officially maintained by PrairieLearn, so we can offer only limited support.

- Project poster and slides: **[STAR project slides](https://drive.google.com/file/d/1GgIRuvJvc0LHiFusnHn7c4tvOCQBMQPB/view?usp=sharing)**
- Element: `pl-sketch-extension`, a modified copy of PrairieLearn's built-in [`pl-sketch`](https://docs.prairielearn.com/elements/pl-sketch/) element

## What it does

Students can sketch directly on the canvas or start with a drawing on graph paper. In the examples, select **Draw or edit** before drawing on the canvas. For a paper sketch, select **Import photo** to take a photo or choose an image file. The element detects the axes and curve, then displays the photo beside the digital graph for review.

- **Yes, put it on the canvas** places the curve on the normal `pl-sketch` canvas, using the question's own drawing tool. Select **Draw or edit** to make changes after importing. The same `pl-sketch-grade` rules apply to both input methods.
- **No, let me fix it** opens a set of repair tools: rotate the photo, draw or erase parts of the curve, and place the axes by hand.

Everything runs in the student's browser. The photo is never uploaded or stored, and only the resulting curve is submitted. No external service, API key or extra Docker image is needed.

<img src="docs/question_with_photo_button.png" width="500" alt="Example graph question with Draw or edit and Import photo in the toolbar">

*Select Draw or edit to draw on the canvas, or Import photo to start from paper.*

<img src="docs/photo_check_screen.png" width="700" alt="The check screen: the photo with the detected curve, next to the digital graph">

*After the photo is taken, the student checks the detected curve (left) against the digital graph (right).*

<img src="docs/graded_after_import.png" width="500" alt="The imported curve on the canvas after Save & Grade, scored 100%">

*The imported curve is graded by the question's normal `pl-sketch-grade` rules.*

## Trying it out

This repository is a small, self-contained PrairieLearn course. To run it locally with [Docker](https://docs.prairielearn.com/installing/):

```bash
git clone https://github.com/samhilkey/pl-oer-element-sketch2graph.git
docker run -it --rm -p 3000:3000 \
  -v "$PWD/pl-oer-element-sketch2graph":/course \
  prairielearn/prairielearn
```

Open <http://localhost:3000>, click **Load from disk**, and open the course **Oer-sketch2graph**.

- To try the questions one by one, go to **Questions** and open any question's **Preview**.
- To try them as a student would, open the course instance **Example**, then the assessment **HW1: Sketch a graph on paper and import a photo**.

You don't need to draw anything to test the photo import. The folder [`docs/sample_photos/`](docs/sample_photos/) has a photo for each example question. Select **Import photo**, then **Choose photo**, and pick the matching file. Confirm the preview, then select **Draw or edit** to make changes on the canvas. **Take photo** uses your webcam. Browsers allow the camera only on `https://` pages or `localhost`.

On narrow screens, open **More** in the toolbar to find hidden tools.

To simulate authoring, edit any `questions/*/question.html` file (for example, change the function in `photo_sketch_parabola`) and reload the question page. After a change to a JSON file, click **Load from disk** again.

## Example questions

| Question | What it shows |
|---|---|
| [`photo_sketch_freeform_demo`](questions/photo_sketch_freeform_demo/question.html) | The smallest setup: a free-draw canvas with the **Import photo** button, `allow-blank`, and no grading rules. Students can try the import with any graph. |
| [`photo_sketch_parabola`](questions/photo_sketch_parabola/question.html) | A graded question for $y = (x-1)^2 - 4$, with a 1-unit grid that matches graph paper. |
| [`photo_sketch_rational_asymptote`](questions/photo_sketch_rational_asymptote/question.html) | A graded question with two branches and a vertical asymptote. It grades each branch separately and uses `undefined-in` to check that the branches are not joined. |
| [`photo_sketch_on_off_comparison`](questions/photo_sketch_on_off_comparison/question.html) | The same canvas with the photo import switched on and off, using the `spline` tool. Without `allow-hand-drawn`, the element behaves exactly like `pl-sketch`. |

The assessment [`photo_sketch_examples`](courseInstances/Example/assessments/photo_sketch_examples/infoAssessment.json) contains all four.

## Checking a photo import

Run `node --test tests/photo-import.test.cjs` from the repository root with Node.js 20 or later. The [tests](tests/photo-import.test.cjs) use synthetic curves and a stand-in for the canvas. They check what happens **after** recognition, when the student confirms a graph. No extra packages are needed.

To check recognition and grading in PrairieLearn, open **Example → HW1**. Select **Import photo** (the camera icon), then **Choose photo**. Compare the paper sketch with the preview, then confirm the import and check the canvas. If they differ, note where the first change appears.

| Example and sample photo | What to check |
|---|---|
| Rational function · [paper_rational.jpg](docs/sample_photos/paper_rational.jpg) | Follow both branches through the preview and onto the canvas. The gap at $x = 1$ should stay open. After **Save & Grade**, check the feedback for each branch and for the gap separately. |
| Parabola · [paper_parabola.jpg](docs/sample_photos/paper_parabola.jpg) | Check that the vertex is near $(1,-4)$. If the trace misses part of the curve, choose **No, let me fix it**, repair the trace, and verify that the canvas matches the corrected preview. |
| Photo on/off · [paper_x2.jpg](docs/sample_photos/paper_x2.jpg) | On the second canvas, select **Draw or edit** (the spline tool) and place a few points. Only the first toolbar should offer **Import photo**. Import the sample there and check that the points on the second canvas stay in place. |

## Using the element in your course

1. Copy the folder `elements/pl-sketch-extension/` into the `elements/` folder of your course repository and sync.
2. In a question, use `<pl-sketch-extension>` wherever you would use `<pl-sketch>`, and add `allow-hand-drawn="true"`. The `pl-sketch-tool`, `pl-sketch-grade`, `pl-sketch-initial` and `pl-sketch-solution` tags work as in `pl-sketch`. All parameters are listed below.
3. The question needs at least one editable curve tool (`free-draw`, `spline` or `polyline`). The imported curve goes into the first such tool. Its `label` sets the drawing button text. If you change **Draw or edit**, use the same wording in the student instructions.

### Example

```html
<pl-sketch-extension answers-name="graph" x-range="-5,5" y-range="-5,5" width="500" height="500"
    unit-grid="true" allow-hand-drawn="true">
  <pl-sketch-tool id="draw" type="free-draw" label="Draw or edit"></pl-sketch-tool>
  <pl-sketch-grade type="match-function" tool-id="draw" function="(x-1)**2-4" x-range="-2,4"></pl-sketch-grade>
</pl-sketch-extension>
```

### Parameters

The first ten element attributes and all inner tags work as in `pl-sketch`. For details on each tool and grading type, see the [`pl-sketch` documentation](https://docs.prairielearn.com/elements/pl-sketch/).

#### `pl-sketch-extension`

| Attribute | Type | Default | Description |
|-----------|------|---------|-------------|
| `answers-name` | string (**required**) | — | Unique name for the element. |
| `weight` | integer | `1` | Weight of the element in the question score. |
| `x-range` | string | `"-5,5"` | x-axis range, such as `"-10,10"`. |
| `y-range` | string | `"-5,5"` | y-axis range. |
| `width` | integer | `800` | Canvas width in pixels (at most 900). |
| `height` | integer | `450` | Canvas height in pixels. Use the same value as `width` for square grid boxes. |
| `read-only` | boolean | `false` | Show the canvas without a toolbar. |
| `overlay-solution` | boolean | `true` | Draw the sample solution over the submission when the answer is shown. |
| `enforce-bounds` | boolean | `false` | Keep objects from being dragged off the canvas. |
| `allow-blank` | boolean | `false` | Allow an empty canvas to be submitted. |
| `allow-hand-drawn` | boolean | `false` | *New.* Add the **Import photo** button. |
| `unit-grid` | boolean | `false` | *New.* Draw a grid line at every unit, like graph paper. |
| `allow-overlap` | boolean | `false` | *New.* Accept overlapping strokes of the same curve tool instead of giving a format error. |
| `allow-point-calibration` | boolean | `false` | *New.* Let students mark known points to set the scale during photo repair. |
| `photo-workflow` | string | `"paper"` | *New.* `"paper"`, or `"trace"` for an older, experimental workflow. |

#### Inner tags

| Tag | Required attributes | Optional attributes |
|-----|---------------------|---------------------|
| `pl-sketch-tool` | `type` (`free-draw`, `spline`, `polyline`, `polygon`, `line`, `point`, `horizontal-line` or `vertical-line`), `id` | `label`, `color`, `limit`, `read-only`, `helper`, `group`; depending on type: `dash-style`, `direction-constraint`, `length-constraint`, `arrowhead`, `size`, `hollow`, `fill-color`, `opacity` |
| `pl-sketch-grade` | `type` (`match-function`, `match`, `count`, `defined-in`, `undefined-in`, `less-than`, `greater-than`, `monot-increasing`, `monot-decreasing`, `concave-up` or `concave-down`), `tool-id` | `x-range`, `tolerance`, `weight`, `feedback`, `stage`, `debug`; depending on type: `function`, `x`, `y`, `count`, `mode`, `endpoint`, `allow-undefined`, `xy-flip`, `y-range` |
| `pl-sketch-initial`, `pl-sketch-solution` | `tool-id`, and either `coordinates` or `function` | `x-range` |

Photo import fills the first editable `free-draw`, `spline` or `polyline` tool. Newer `pl-sketch` attributes such as `x-axis-label` are not supported yet.

### Writing good photo questions

- Tell students to **draw only the curve**: no asymptotes, arrows or labels. Today the importer reads every dark mark near the curve as part of the curve. The photo import screen shows the same advice.
- Ask for graph paper and a dark pen or marker. Pencil and lined paper work less well.
- Match the canvas to graph paper. Use `unit-grid="true"` and a small range, so that one grid square on paper is one unit on the canvas.
- Grade only where the curve is on screen. For example, $y = (x-1)^2 - 4$ leaves the window $y \le 5$ outside $-2 \le x \le 4$, so the example's `match-function` uses `x-range="-2,4"`.
- For asymptotes, grade each branch with its own `x-range` and add an `undefined-in` rule across the gap, as in `photo_sketch_rational_asymptote`. `undefined-in` accepts up to `tolerance` pixels of drawing in the gap (default 20). Set it to about half the width of the gap in pixels.
- In `function` strings, write `**` for powers and `2*x` for products. The grader rejects `^` and `2x`.

## Files

```
elements/pl-sketch-extension/
  pl-sketch.py, pl_sketch_grading.py, pl-sketch.mustache, pl-sketch.css   element controller, grader and template (from pl-sketch)
  pl-sketch.js            canvas setup; adds the Import photo button and dialog
  star-photo.js           the photo import app (generated; runs inside an iframe in the dialog)
  star-fit.js             places the imported curve on the canvas tool
  star-calibration.js     known-point calibration (allow-point-calibration)
  star-photo-trace.js     the experimental "trace" workflow
questions/                four example questions, each with screenshot0.png and screenshot1.png
courseInstances/Example/  an example instance with one assessment containing all questions
docs/                     README images and sample photos
```

The element depends on the SketchResponse library (`@prairielearn/sketchresponse`), which ships with PrairieLearn. The photo import's interface loads two web fonts from Google Fonts. Without network access it falls back to system fonts.

## Known limitations

- The importer reads one or more curves that are functions of x. Circles, loops and vertical lines are not supported.
- Asymptotes, arrows, labels and points drawn on paper are read as part of the curve. A curve that runs along an axis can be cut where it touches the axis. Students can fix both with **Draw or erase parts**.
- There is no perspective correction. Photos taken at a steep angle can produce a skewed graph. Hold the phone straight above the page.
- The axis scale is taken from the grid. If a student's tick marks are not one unit per grid square, they need to set the scale with **Place the axes**.
- In our classroom trials, a submission whose only stroke in a graded range was perfectly vertical made the `match-function` grader fail with an error. Avoid graded ranges that end right at a vertical asymptote.

## Background

We built this element for the STAR course at UC Berkeley. In a small pilot study with algebra and precalculus students and teachers, students compared sketching directly on the canvas with sketching on paper and importing a photo. The study results are summarized in our project slides (link at the top).

## License

The element code is derived from PrairieLearn's `pl-sketch` element (AGPL-3.0). The example questions and documentation are licensed CC BY-NC 4.0, like the other PrairieLearn OER content.
