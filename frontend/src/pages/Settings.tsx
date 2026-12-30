import { useState } from 'react';
import { send } from '../api';
import { Card, PageHead, Seg, Toast, Toggle } from '../ui';
import { useStore } from '../store';
import { useEffect } from 'react';
import { mailConfigured, okEmail, saveMail, sendTest, useMailPref } from '../mail';
import { useCloud } from '../cloud';

export default function Settings() {
  const { asset, meta, settings, setSettings, resetParams, spec, result, history, refreshHistory, refreshAlerts } = useStore();
  const [msg, setMsg] = useState(''); const mp = useMailPref(); const cloud = useCloud(); const [mailOk, setMailOk] = useState<boolean | null>(null); const [em, setEm] = useState(mp.email || cloud.user?.email || '');
  useEffect(() => { mailConfigured().then(setMailOk); }, []);
  return <div className="page" style={{ maxWidth: 1000 }}>
    <PageHead eyebrow="System" title="Settings" sub="Preferences are stored in this browser." />
    <div className="grid g2">
      <Card title="3D graphics" sub="Lower quality if the workspace feels slow on this computer.">
        <div className="fld" style={{ gridTemplateColumns: '1fr auto' }}><label>Render quality</label><Seg value={settings.quality} onChange={(v) => setSettings({ quality: v })} options={[['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]} /></div>
        <p className="muted small" style={{ margin: '4px 0 10px' }}>Low: no shadows or bloom. Medium: soft shadows, bloom, 1.5x pixels. High: 4K shadows, MSAA, 2x pixels.</p>
        <div className="fld" style={{ gridTemplateColumns: '1fr auto' }}><label>Theme</label><Seg value={settings.theme} onChange={(v) => setSettings({ theme: v })} options={[['dark', 'Dark'], ['light', 'Light']]} /></div>
        <div className="fld" style={{ gridTemplateColumns: '1fr auto' }}><label>Model switcher style</label><Seg value={settings.switcher} onChange={(v) => setSettings({ switcher: v })} options={[['orbit', 'Orbit'], ['carousel', 'Carousel']]} /></div>
        <p className="muted small" style={{ margin: '0 0 10px' }}>Move the pointer to the top centre of the screen to open the model switcher. Swipe with two fingers, drag, or use the arrow keys.</p>
        <Toggle label="Slowly rotate the camera" on={settings.autoRotate} onChange={(v) => setSettings({ autoRotate: v })} />
      </Card>
      <Card title="Simulation" sub="How the engine reacts to your input.">
        <Toggle label="Live recompute while editing parameters" on={settings.live} onChange={(v) => setSettings({ live: v })} />
        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <button className="btn" onClick={() => { resetParams(); setMsg('Parameters reset to defaults'); }}>Reset parameters</button>
          <button className="btn danger" onClick={async () => { await send('/api/v1/alerts', 'DELETE'); refreshAlerts(); setMsg('Alert log cleared'); }}>Clear alert log</button>
          <button className="btn danger" onClick={async () => { await Promise.all(history.map((h) => send(`/api/v1/simulations/${h.simulation_id}`, 'DELETE').catch(() => {}))); refreshHistory(); setMsg('Run history cleared'); }}>Clear run history</button>
        </div>
      </Card>
      <Card title="Email alerts" sub="Get an email when something very dangerous is found.">
        <Toggle label="Email me about the most dangerous situations" on={mp.on} onChange={(v) => saveMail({ on: v, email: em })} />
        <div className="mailrow"><input className="inp" type="email" placeholder="you@example.com" value={em} onChange={(e) => setEm(e.target.value)} onBlur={() => saveMail({ on: mp.on, email: em })} />
          <button className="btn" disabled={!okEmail(em)} onClick={async () => { saveMail({ on: mp.on, email: em }); setMsg(await sendTest(em)); }}>Send test email</button></div>
        <div className="foot" style={{ marginTop: 10 }}><div className="txt">{mailOk === false ? 'Email is not set up on this server yet, so nothing can be sent.' : 'Sent only for failing safety checks, risk above 50%, or a sensor alarm. At most one email per problem every 6 hours. Emails go out only while this site is open.'}</div></div>
      </Card>
      <Card title="Engine" sub="What is running behind the interface.">
        <div className="kv"><span>Model</span><span>{result?.model_version ?? '—'}</span><span>Engine</span><span>{result?.engine ?? '—'}</span><span>Input factors</span><span>{spec ? spec.parameters.length + spec.selects.length : '—'}</span><span>Parts checked</span><span>{result?.segments?.length ?? '—'}</span><span>Limit states</span><span>{Object.keys(meta?.limit_states ?? {}).length || '—'}</span><span>Saved runs</span><span>{history.length}</span></div>
      </Card>
      <Card title="Method" sub={asset === 'pipeline' ? 'Relations used by the screening engine.' : 'Checks the screening engine runs for this asset.'}>
        <ul className="small muted" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>
          {asset === 'pipeline' ? <><li>Barlow hoop stress on corroded wall, plus thermal and seismic axial stress</li><li>Joukowsky surge reduced by valve closure time</li><li>Spangler ring deflection under soil prism and wheel loads</li><li>Modified B31G burst pressure with a corrosion pit</li><li>Soil corrosivity points, coating decay, cathodic protection, pitting factor</li><li>Miner fatigue from pressure cycling; lognormal reliability per limit state</li></> : Object.values(meta?.limit_states ?? {}).map((l: any) => <li key={l}>{l}</li>)}
        </ul>
      </Card>
    </div>
    <p className="muted small" style={{ marginTop: 16 }}>Demonstration software. Outputs are screening estimates and must not be used for safety decisions.</p>
    {msg && <Toast msg={msg} onDone={() => setMsg('')} />}
  </div>;
}
