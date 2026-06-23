# CAD Quick Image Private Repository and Showcase Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce a sanitized, tested CAD OLE image insertion tool in a private GitHub repository and add a professional, non-downloadable case study to the public portfolio.

**Architecture:** Keep the private tool in a new sibling repository, with pure image-processing logic separated from Windows/AutoCAD automation so most behavior is testable without touching a drawing. Keep the public portfolio limited to a case-study presentation and generated/test screenshots that contain no source code, private URLs, internal paths, or production drawings.

**Tech Stack:** Python 3.10+, Pillow, pywin32, AutoCAD 2022 COM, Windows batch launchers, Python `unittest`, static HTML/CSS/JS, GitHub private repository, GitHub Pages.

---

### Task 1: Create the sanitized private project

**Files:**
- Create: `../cad-quick-image/.gitignore`
- Create: `../cad-quick-image/requirements.txt`
- Create: `../cad-quick-image/README.md`
- Create: `../cad-quick-image/快速插图.py`
- Create: `../cad-quick-image/[0]首次使用-安装依赖.bat`
- Create: `../cad-quick-image/[1]CAD插入OLE图片.bat`
- Create: `../cad-quick-image/[2]CAD快捷键监听.bat`

- [ ] **Step 1: Extract the supplied ZIP into a temporary inspection directory**

At execution time, resolve the user-provided archive reference into the process-only environment variable `CAD_QUICK_IMAGE_ZIP` without writing its value to tracked files. Run: `Expand-Archive -LiteralPath $env:CAD_QUICK_IMAGE_ZIP -DestinationPath "$env:TEMP\cad-quick-image-source" -Force`.

Expected: five source files are available without modifying the original archive.

- [ ] **Step 2: Copy only source files into the new project and rename the Python entry point**

Copy the three batch files, the Markdown guide, and `插入OLE图片.py`; do not copy generated `output/`, BMP files, caches, DWG files, or the original ZIP.

- [ ] **Step 3: Remove environment-specific values**

Replace the network initial directory with the script directory:

```python
SCRIPT_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = SCRIPT_DIR / "output"
TEMP_DIR = Path(os.environ.get("TEMP", str(SCRIPT_DIR))) / "cad_quick_image"
```

Remove every hard-coded `C:\Users\...` Python candidate from the batch launchers. Resolve Python only with `py -3` followed by `python` from PATH.

- [ ] **Step 4: Stop silent dependency installation**

`ensure_dependencies()` must report the exact install command and exit non-zero instead of running pip:

```python
raise RuntimeError("缺少依赖，请先运行 [0]首次使用-安装依赖.bat")
```

- [ ] **Step 5: Add project metadata**

`requirements.txt`:

```text
Pillow>=10,<13
pywin32>=306
```

`.gitignore`:

```text
__pycache__/
*.py[cod]
.venv/
output/
*.bmp
*.dwg
*.dxf
*.log
```

- [ ] **Step 6: Initialize and commit**

Run: `git init -b main`, then commit as `Initialize sanitized CAD quick image tool`.

### Task 2: Add testable image-processing boundaries

**Files:**
- Create: `../cad-quick-image/cad_quick_image/__init__.py`
- Create: `../cad-quick-image/cad_quick_image/core.py`
- Create: `../cad-quick-image/tests/test_core.py`
- Modify: `../cad-quick-image/快速插图.py`

- [ ] **Step 1: Write failing image conversion tests**

```python
class PrepareImageTests(unittest.TestCase):
    def test_large_image_is_scaled_inside_limits(self):
        source = self.root / "large.png"
        Image.new("RGBA", (1200, 900), (20, 120, 80, 180)).save(source)
        result = prepare_image(source, self.temp_dir, self.output_dir, 600, 450)
        with Image.open(result.temp_bmp) as converted:
            self.assertEqual(converted.size, (600, 450))
            self.assertEqual(converted.mode, "RGB")

    def test_small_image_keeps_dimensions(self):
        source = self.root / "small.jpg"
        Image.new("RGB", (320, 180), "white").save(source)
        result = prepare_image(source, self.temp_dir, self.output_dir, 600, 450)
        self.assertEqual(result.final_size, (320, 180))
        self.assertTrue(result.backup_bmp.exists())
```

- [ ] **Step 2: Run tests and confirm failure**

Run: `python -m unittest discover -s tests -v`

Expected: import failure for `cad_quick_image.core`.

- [ ] **Step 3: Implement the pure conversion API**

```python
@dataclass(frozen=True)
class PreparedImage:
    temp_bmp: Path
    backup_bmp: Path
    original_size: tuple[int, int]
    final_size: tuple[int, int]

def unique_output_path(directory: Path, stem: str, suffix: str) -> Path:
    candidate = directory / f"{stem}{suffix}"
    counter = 2
    while candidate.exists():
        candidate = directory / f"{stem}_{counter}{suffix}"
        counter += 1
    return candidate

def prepare_image(source: Path, temp_dir: Path, output_dir: Path,
                  max_width: int, max_height: int) -> PreparedImage:
    temp_dir.mkdir(parents=True, exist_ok=True)
    output_dir.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as opened:
        image = opened.convert("RGB")
        original_size = image.size
        image.thumbnail((max_width, max_height), Image.Resampling.LANCZOS)
        final_size = image.size
        temp_bmp = temp_dir / f"{source.stem}.bmp"
        backup_bmp = unique_output_path(output_dir, source.stem, ".bmp")
        image.save(temp_bmp, "BMP")
        image.save(backup_bmp, "BMP")
    return PreparedImage(temp_bmp, backup_bmp, original_size, final_size)
```

Use a timestamp plus index-free stem suffix when a backup filename already exists so repeated runs never overwrite an earlier backup.

- [ ] **Step 4: Route the UI entry point through `prepare_image`**

The AutoCAD workflow consumes `PreparedImage.temp_bmp`; console output uses `original_size`, `final_size`, and `backup_bmp`.

- [ ] **Step 5: Run tests and commit**

Run: `python -m unittest discover -s tests -v`

Expected: all core tests pass. Commit as `Add tested image preparation core`.

### Task 3: Harden environment checks and AutoCAD integration testing

**Files:**
- Create: `../cad-quick-image/cad_quick_image/environment.py`
- Create: `../cad-quick-image/tests/test_environment.py`
- Create: `../cad-quick-image/scripts/check_environment.py`
- Modify: `../cad-quick-image/快速插图.py`

- [ ] **Step 1: Write failing environment tests**

```python
def test_report_marks_missing_modules():
    report = build_environment_report(
        platform_name="Windows",
        module_available=lambda name: name != "PIL",
        autocad_probe=lambda: (True, "AutoCAD 2022"),
    )
    self.assertFalse(report.ready)
    self.assertIn("Pillow", report.missing)
```

- [ ] **Step 2: Implement an injectable environment report**

```python
@dataclass(frozen=True)
class EnvironmentReport:
    ready: bool
    windows: bool
    python_version: str
    autocad: str | None
    missing: tuple[str, ...]
```

The real probe checks `PIL`, `win32com.client`, `win32clipboard`, AutoCAD COM registration, and whether an AutoCAD process is currently available. It must not create a drawing or install packages.

- [ ] **Step 3: Add `--check` and `--self-test` modes**

`--check` prints the environment report. `--self-test` creates a temporary PNG, calls `prepare_image`, validates the BMP, removes temporary files, and exits without opening AutoCAD.

- [ ] **Step 4: Add guarded CAD integration mode**

`--cad-test` connects to AutoCAD, creates a new blank document, inserts a generated test image, compares model-space object count before/after, then closes that document without saving. It must abort if it cannot prove that the active document is the newly created test document.

- [ ] **Step 5: Run verification and commit**

Run:

```powershell
python -m unittest discover -s tests -v
python 快速插图.py --check
python 快速插图.py --self-test
python -m py_compile 快速插图.py cad_quick_image\*.py
```

When AutoCAD is available, run `python 快速插图.py --cad-test`; record the exact result in README. Commit as `Harden environment and CAD checks`.

### Task 4: Document and publish the private repository

**Files:**
- Modify: `../cad-quick-image/README.md`
- Create: `../cad-quick-image/TEST_RESULTS.md`

- [ ] **Step 1: Write beginner-friendly setup and usage**

Document Windows + AutoCAD 2022 prerequisites, first-time dependency install, direct mode, hotkey mode, output directory, `--check`, `--self-test`, and safe troubleshooting.

- [ ] **Step 2: Record test evidence**

`TEST_RESULTS.md` must list date, OS, Python version, AutoCAD version, unit-test count, environment-check result, self-test result, CAD integration result, and any remaining limitation.

- [ ] **Step 3: Scan for private environment data**

Run a recursive scan for `192.168.`, `C:\Users\`, real OneDrive paths, DWG/DXF/BMP output, secrets, and private portfolio data. Expected: no sensitive matches in tracked files.

- [ ] **Step 4: Create `poiu89u/cad-quick-image` as a private GitHub repository**

Use authenticated GitHub UI/API, set visibility to private, add the remote, push `main`, and verify an unauthenticated request cannot read repository contents.

### Task 5: Add a professional public case study

**Files:**
- Modify: `index.html`
- Modify: `styles.css`
- Create: `assets/cad-quick-image-workflow.svg`
- Create: `assets/cad-quick-image-test.webp`

- [ ] **Step 1: Add semantic case-study markup**

Add a featured project section containing: “批量选图 → 自动转换 → OLE 真正嵌入”, direct/hotkey modes, AutoCAD 2022 compatibility, verified test status, and a clear “私有工具，仅展示能力” label. Do not add a download or repository link.

- [ ] **Step 2: Add professional engineering visuals**

Create a workflow visual using CAD dimensions, grid lines, source-image/BMP/OLE stages, and a sanitized test screenshot. The screenshot must use a generated test image and blank drawing only.

- [ ] **Step 3: Extend the existing design system**

Use the existing teal/amber/green palette, 8px-or-less card radii, stable aspect ratios, desktop two-column case layout, and mobile single-column flow. Avoid nested cards, decorative gradients, and oversized text inside compact panels.

- [ ] **Step 4: Verify the public boundary**

Search `index.html`, CSS, JS, and assets for the private repository URL, local paths, internal network addresses, usernames, and source snippets. Expected: no private detail is exposed.

- [ ] **Step 5: Commit**

Commit as `Showcase CAD quick image workflow`.

### Task 6: End-to-end verification and Pages publication

**Files:**
- Modify only if verification finds a defect.

- [ ] **Step 1: Run all private-tool checks again**

Run unit tests, syntax compilation, `--check`, `--self-test`, and the guarded `--cad-test` when AutoCAD can be started safely.

- [ ] **Step 2: Verify the website locally**

Serve the portfolio locally and use browser automation at 1440×1000 and 390×844. Assert all images load, there is no horizontal overflow, existing AI/CAD/resume sections remain available, and no download button exists for the private tool.

- [ ] **Step 3: Push the portfolio and verify GitHub Pages**

Push `personal-portfolio/main`, open `https://poiu89u.github.io/personal-portfolio/`, and verify the published page contains the CAD quick-image case study rather than README/source content.

- [ ] **Step 4: Final privacy and repository visibility audit**

Confirm the tool repository is private and downloadable by the authenticated owner, while the public website contains only the approved case-study content.
