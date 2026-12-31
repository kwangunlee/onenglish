"""Share one browser implementation between the classroom and standalone practice."""
from pathlib import Path

HERE = Path(__file__).resolve().parent
CHARACTER_MODULES = (
    "scenery", "face", "luna", "plush", "racer", "face3d", "luna3d", "plush3d",
    "racer3d", "stage3d", "lunaActs", "plushActs", "zoomActs", "acting", "gestures", "effects",
)


def character_script():
    # Bundle the local 3D renderer with both classroom and offline practice.
    # Keep its UMD export private. Only instantiate on entering a 3D conversation.
    vendor = HERE / "vendor"
    license_text = (vendor / "THREE-LICENSE.txt").read_text("utf8")
    source = (vendor / "three.min.js").read_text("utf8")
    three = ("/* " + license_text + " */\nfunction lessonThree(){"
             "if(lessonThree.instance)return lessonThree.instance;"
             "const exports={},module={exports};\n" + source +
             "\n;return lessonThree.instance=module.exports}")
    parts = [(HERE / f"{name}.js").read_text("utf8") for name in CHARACTER_MODULES]
    return "\n;\n".join([three, *parts])


def student_script():
    """Use the same action catalog in the class, practice and preview builds."""
    return "\n;\n".join([character_script(), (HERE / "companion.js").read_text("utf8"),
                         (HERE / "student.js").read_text("utf8")])
