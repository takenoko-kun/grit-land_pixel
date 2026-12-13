"""Detect seams in the live ground compositor independent of terrain colours."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright


def check(page, html):
    # Uniform opaque sheets must completely cover the viewport. Measuring partial
    # coverage also catches one-pixel seams that are invisible on a dark map.
    start = 'let groundBuffer;' if 'let groundBuffer;' in html else 'function drawGround('
    source = html[html.index(start):html.index('// Water and placement aids')]
    result = page.evaluate("""() => {
      const W=1280,H=720,GW=128,GH=96,cam={};
      const canvas=document.createElement('canvas');
      canvas.width=W;canvas.height=H;
      const ctx=canvas.getContext('2d',{alpha:false});
      ctx.imageSmoothingEnabled=false;
      const tile=document.createElement('canvas');
      tile.width=GW;tile.height=GH;
      const g=tile.getContext('2d');
      g.fillStyle='white';g.fillRect(0,0,GW,GH);
      const getGroundSheet=()=>tile,prepareLeadingSheet=()=>{};
    """ + source + """
      }
      let frames=0,bad=0,first;
      for(const zoom of [.75,.84,1,1.125,1.227,1.25,1.5,1.86,2]){
        for(let n=0;n<12;n++){
          Object.assign(cam,{x:137.5+n/24,y:138.5+n/12,zoom});
          ctx.fillStyle='black';ctx.fillRect(0,0,W,H);
          ctx.save();ctx.translate(W/2,H/2);ctx.scale(zoom,zoom);ctx.translate(-W/2,-H/2);
          drawGround(0);ctx.restore();
          const pixels=ctx.getImageData(0,0,W,H).data;
          frames++;
          for(let i=0;i<pixels.length;i+=4)if(pixels[i]<255){
            first??={zoom,n,x:i/4%W,y:Math.floor(i/4/W),value:pixels[i]};
            bad++;break;
          }
        }
      }
      return {frames,bad,first};
    }""")
    print(result)
    assert result['bad'] == 0


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--executable')
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.executable, args=['--enable-accelerated-2d-canvas','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        check(browser.new_page(), (args.root/'index.html').read_text(encoding='utf-8'))
        browser.close()
