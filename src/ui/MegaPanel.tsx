import { LayoutPanelTop } from 'lucide-react';
import { useState } from 'react';
import { FEATURED_STYLES, IMAGE_POSITIONS, MEGA_ITEM_STYLES, type FeaturedStyle, type ImagePosition, type MegaItemStyle } from '../model/types';
import { useStore } from '../state/store';
import { Field, Range, Section, Toggle, UrlInput } from './common';
import { ImageField } from './ImageField';
import { MegaBuilder } from './MegaBuilder';

export function MegaPanel() {
  const project = useStore((s) => s.project)!;
  const { setMeta, setLayout, setMega, setBanner, setCta, setColumnWidth } = useStore.getState();
  const [building, setBuilding] = useState(false);
  const { layout } = project;
  const { mega, cta } = layout;

  if (project.pattern !== 'mega') {
    return (
      <div className="stack-gap">
        <p className="empty">These settings shape the mega menu pattern. Your project currently uses another pattern.</p>
        <button type="button" className="btn primary" onClick={() => setMeta({ pattern: 'mega' })}>Switch to mega menu</button>
      </div>
    );
  }

  return (
    <div className="stack-gap">
      <button type="button" className="btn primary" onClick={() => setBuilding(true)}><LayoutPanelTop size={16} aria-hidden /> Arrange columns visually</button>

      <Section title="Columns and width" defaultOpen>
        <div className="two">
          <Field label="Columns">
            {(f) => (
              <select id={f} value={layout.megaColumns} onChange={(e) => setLayout({ megaColumns: Number(e.target.value) as 2 | 3 | 4 })}>
                <option value={2}>2</option><option value={3}>3</option><option value={4}>4</option>
              </select>
            )}
          </Field>
          <Field label="Panel width" help="Full width spans the navigation bar. Constrained keeps the menu to a set width.">
            {(f) => (
              <select id={f} value={layout.megaWidth === 'content' ? 'content' : 'full'} onChange={(e) => setLayout({ megaWidth: e.target.value as 'content' | 'full' })}>
                <option value="full">Full width</option><option value="content">Constrained</option>
              </select>
            )}
          </Field>
        </div>
        {layout.megaWidth === 'content' && <Range label="Constrained width" value={mega.maxWidth} min={480} max={1400} step={10} unit="px" onChange={(maxWidth) => setMega({ maxWidth })} />}
        {Array.from({ length: layout.megaColumns }, (_, i) => (
          <Range key={i} label={`Column ${i + 1} width`} help={i === 0 ? 'Column widths are relative: a column set to 2 is twice as wide as one set to 1.' : undefined} value={mega.widths[i]} min={1} max={6} onChange={(w) => setColumnWidth(i, w)} />
        ))}
        <Field label="Content alignment">
          {(f) => (
            <select id={f} value={mega.contentAlign} onChange={(e) => setMega({ contentAlign: e.target.value as 'start' | 'center' })}>
              <option value="start">Left</option><option value="center">Centred</option>
            </select>
          )}
        </Field>
      </Section>

      <Section title="Links">
        <Field label="Link layout" help="“Icon and description” puts each icon in a tile and stresses the label.">
          {(f) => (
            <select id={f} value={mega.itemStyle} onChange={(e) => setMega({ itemStyle: e.target.value as MegaItemStyle })}>
              {MEGA_ITEM_STYLES.map((v) => <option key={v} value={v}>{v === 'list' ? 'Simple list' : 'Icon and description'}</option>)}
            </select>
          )}
        </Field>
        <Toggle label="Show icons" checked={layout.showIcons} onChange={(showIcons) => setLayout({ showIcons })} />
        <Toggle label="Show descriptions" checked={layout.showDescriptions} onChange={(showDescriptions) => setLayout({ showDescriptions })} />
      </Section>

      <Section title="Featured links and image cards">
        <div className="two">
          <Field label="Featured style" help="How featured links look in the side area: plain links, or cards with their image.">
            {(f) => (
              <select id={f} value={mega.featuredStyle} onChange={(e) => setMega({ featuredStyle: e.target.value as FeaturedStyle })}>
                {FEATURED_STYLES.map((v) => <option key={v} value={v}>{v === 'list' ? 'Plain' : 'Image cards'}</option>)}
              </select>
            )}
          </Field>
          <Field label="Image position" help="Where the picture sits on an image card. Needs the Image cards style and an image on the item.">
            {(f) => (
              <select id={f} value={mega.imagePosition} onChange={(e) => setMega({ imagePosition: e.target.value as ImagePosition })}>
                {IMAGE_POSITIONS.map((v) => <option key={v} value={v}>{{ top: 'Above', left: 'Left', right: 'Right', cover: 'Behind text' }[v]}</option>)}
              </select>
            )}
          </Field>
        </div>
        <div className="two">
          <Field label="Side area position" help="The side area holds featured links, the menu’s image and the call to action.">
            {(f) => (
              <select id={f} value={mega.asidePosition} onChange={(e) => setMega({ asidePosition: e.target.value as 'left' | 'right' })}>
                <option value="right">Right</option><option value="left">Left</option>
              </select>
            )}
          </Field>
        </div>
        <Range label="Side area width" value={mega.asideWidth} min={160} max={400} step={10} unit="px" onChange={(asideWidth) => setMega({ asideWidth })} />
        <p className="hint">Mark items “Featured” in the Item tab to place them here. Add an image to each for image cards.</p>
      </Section>

      <Section title="Promotional banner">
        <Toggle label="Show banner" checked={mega.banner.enabled} onChange={(enabled) => setBanner({ enabled })} />
        {mega.banner.enabled && (
          <>
            <Field label="Heading">{(f) => <input id={f} value={mega.banner.title} maxLength={80} onChange={(e) => setBanner({ title: e.target.value })} />}</Field>
            <Field label="Text">{(f) => <input id={f} value={mega.banner.text} maxLength={200} onChange={(e) => setBanner({ text: e.target.value })} />}</Field>
            <Field label="Button label">{(f) => <input id={f} value={mega.banner.label} maxLength={40} onChange={(e) => setBanner({ label: e.target.value })} />}</Field>
            <Field label="Button URL">{(f) => <UrlInput id={f} value={mega.banner.url} onChange={(url) => setBanner({ url })} />}</Field>
            <ImageField label="Banner image" value={mega.banner.image} onChange={(image) => setBanner({ image })} />
            <div className="two">
              <Field label="Position">
                {(f) => <select id={f} value={mega.banner.position} onChange={(e) => setBanner({ position: e.target.value as 'top' | 'bottom' })}><option value="top">Top of panel</option><option value="bottom">Bottom of panel</option></select>}
              </Field>
              <Field label="Tone">
                {(f) => <select id={f} value={mega.banner.tone} onChange={(e) => setBanner({ tone: e.target.value as 'accent' | 'neutral' })}><option value="neutral">Neutral</option><option value="accent">Accent</option></select>}
              </Field>
            </div>
          </>
        )}
      </Section>

      <Section title="Call to action">
        <Toggle label="Show call to action" checked={cta.enabled} onChange={(enabled) => setCta({ enabled })} />
        {cta.enabled && (
          <>
            <Field label="Heading">{(f) => <input id={f} value={cta.title} maxLength={80} onChange={(e) => setCta({ title: e.target.value })} />}</Field>
            <Field label="Text">{(f) => <input id={f} value={cta.text} maxLength={200} onChange={(e) => setCta({ text: e.target.value })} />}</Field>
            <Field label="Button label">{(f) => <input id={f} value={cta.label} maxLength={40} onChange={(e) => setCta({ label: e.target.value })} />}</Field>
            <Field label="Button URL">{(f) => <UrlInput id={f} value={cta.url} onChange={(url) => setCta({ url })} />}</Field>
            <ImageField label="Feature image" value={cta.image} onChange={(image) => setCta({ image })} />
          </>
        )}
      </Section>

      {building && <MegaBuilder onClose={() => setBuilding(false)} />}
    </div>
  );
}
