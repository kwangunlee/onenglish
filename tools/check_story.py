"""Optional Chrome smoke check for Story Quest. Uses no account, student data or microphone."""
from argparse import ArgumentParser
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def play(browser, path, mobile, samples):
    width, height = (390, 844) if mobile else (1366, 768)
    context = browser.new_context(viewport={"width":width,"height":height}, has_touch=mobile)
    if mobile:
        context.grant_permissions([])
    tab = context.new_page()
    errors = []
    tab.on("pageerror",lambda e:errors.append(str(e)))
    tab.set_default_timeout(8000)
    tab.goto(path.as_uri())
    nested = tab.locator("#slot").count()
    if nested:
        tab.locator("#story").click()
    p = tab.frame_locator("iframe") if nested else tab

    def shot(name):
        if samples:
            tab.wait_for_timeout(680)
            tab.screenshot(path=samples / (("mobile-" if mobile else "") + name + ".png"),full_page=True)
        if errors:
            raise AssertionError(errors)

    def press(key):
        button = p.locator(f'button[data-do="{key}"]:visible').first
        button.tap() if mobile else button.click()

    def stage(key):
        p.locator(f'#book[data-page="{key}"]').wait_for()
        print(width,key,flush=True)

    def prompt():
        for _ in range(6):
            if not p.locator('button[data-do="forward"]').count():
                break
            press("forward")

    stage("cover")
    p.locator('#magic[data-luna]').wait_for(timeout=15000)
    print('Luna',p.locator('#magic').get_attribute('data-luna'),flush=True)
    shot("01-start")
    p.locator("#start").click()
    stage("gate")
    prompt()
    press("meaning")
    press("hint")
    shot("02-gate")
    press("tap-door")
    stage("moon")
    prompt()
    press("tap-high")
    assert "하늘" in p.locator("#note").inner_text()
    shot("03-moon")
    press("tap-water")
    stage("reveal")
    tab.wait_for_timeout(1820)
    shot("04-reveal")
    prompt()
    stage("map")
    prompt()
    shot("05-map")
    for k in ("puddle","door","plant"):
        press("tap-"+k)
        tab.wait_for_timeout(1000)
    for route in ["garden","sky"]:
        stage("fork")
        prompt()
        shot("06-fork")
        press("tap-"+route)
        stage("search")
        prompt()
        shot("07-"+route)
        press("tap-bell" if route=="garden" else "tap-star")
        stage("words")
        prompt()
        press("word-1")
        assert "Here" in p.locator("#note").inner_text()
        shot("08-build")
        for i in range(3):
            press("word-"+str(i))
        stage("voice")
        prompt()
        shot("09-voice")
        if route=="garden":
            press("mic")
            if mobile:
                p.locator('#note').get_by_text("마이크를 켤 수 없어요",exact=False).wait_for(timeout=4000)
                press("together")
        else:
            press("together")
        stage("ending")
        if samples:
            tab.wait_for_timeout(6500)
        shot("10-"+route)
        prompt()
        stage("finish")
        press("review")
        press("answer-cloud")
        assert "물웅덩이" in p.locator("#help").inner_text()
        press("answer-water")
        press("answer-call")
        p.locator('[data-do="hear-call"]').wait_for()
        p.locator('#sheet .gold').click()
        if route=="garden":
            press("fork")
    p.locator("#home").click()
    press("shelf")
    assert p.locator(".stamp:enabled").count()==2
    shot("11-shelf")
    press("relive-sky")
    stage("movie")
    press("hold")
    press("meaning")
    press("forward")
    assert "green gate" in p.locator("#speech h2").inner_text()
    shot("12-movie")
    press("rewind")
    assert "rain" in p.locator("#speech h2").inner_text()
    p.locator("#home").click()
    if nested:
        p.locator("#home").click()
        tab.locator("#story").click()
        stage("cover")
        assert "2 / 2" in p.locator("#collection").inner_text()
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("page",nargs="?",type=Path,default=ROOT/"story_quest/index.html")
    parser.add_argument("--samples",type=Path)
    opt=parser.parse_args()
    if opt.samples:
        opt.samples.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        for mobile in (False,True):
            browser=pw.chromium.launch(channel="chrome",args=["--use-fake-device-for-media-stream",
                "--use-fake-ui-for-media-stream"] if not mobile else ["--use-fake-device-for-media-stream"])
            play(browser,opt.page.resolve(),mobile,opt.samples)
            browser.close()
