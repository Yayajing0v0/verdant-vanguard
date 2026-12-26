# -*- coding: utf-8 -*-
"""Builds docs/数值表.md and docs/数值表.xlsx from docs/stats-data.json."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / 'docs' / 'stats-data.json').read_text(encoding='utf-8'))


def num(v, digits=2):
    if v is None:
        return '—'
    if isinstance(v, float):
        s = f'{v:.{digits}f}'.rstrip('0').rstrip('.')
        return s if s else '0'
    return str(v)


def cost(t):
    return f"{num(t['cost'])} / {num(t['cumulative'])}"


def special(t):
    bits = []
    if t['type'] == 'pea':
        if t['branchId'] == 'rapid':
            bits.append('每轮齐射 2 发' if t['tier'] == 2 else '高速单体连射')
        if t['branchId'] == 'fire':
            bits.append(f"灼烧 {num(t['burnDps'])}/秒 × {num(t['burnTime'])}秒")
            bits.append(f"溅射半径 {num(t['splash'])}（次目标 65%）")
    elif t['type'] == 'snow':
        if t['branchId'] == 'shroom':
            bits.append(f"寒霜新星半径 {num(t['novaRadius'])}（群体）")
        if t['branchId'] == 'melon':
            bits.append(f"抛射；溅射半径 {num(t['splash'])}（次目标 65%）")
        if t['slowPct']:
            bits.append(f"减速 {num(t['slowPct'])}% × {num(t['slowTime'])}秒")
    elif t['type'] == 'sun':
        bits.append(f"产金 {num(t['coinAmount'])}/{num(t['coinInterval'])}秒（约 {num(t['coinPerSec'], 3)} 金/秒）")
        if t['burnDps']:
            bits.append(f"灼烧 {num(t['burnDps'])}/秒 × {num(t['burnTime'])}秒")
        if t['splash']:
            bits.append(f"溅射半径 {num(t['splash'])}（次目标 65%）")
    if t['type'] == 'nut':
        g = t['guard']
        bits.append(f"单人卫兵 {num(g['hp'])} HP / {num(g['damage'])} 伤害 / 单人拦截 {g['block']} / 复活 {num(g['respawn'])}秒（每塔 3 人）")
        if g['armor']:
            bits.append(f"护甲 {g['armor']}")
        if g['thornsPct']:
            bits.append(f"反伤 {g['thornsPct']}%")
        if g['slam']:
            bits.append(f"震地 {num(g['slam'])} / {num(g['slamInterval'])}秒")
    if t['type'] == 'bokchoy':
        g = t['guard']
        bits.append(f"场景塔（开局自带、不可建造/铲除）；每塔 3 名菜问士兵，单人 {num(g['hp'])} HP / {num(g['damage'])} 伤害 / {num(g['interval'])}秒")
        if g['armor']:
            bits.append(f"护甲 {g['armor']}")
        if g.get('comboPct'):
            bits.append(f"连击：{g['comboPct']}% 概率追加一次普攻")
        bits.append('复活 8 秒')
    if t['type'] == 'cabbage':
        bits.append(f"场景塔（开局自带、不可建造/铲除）；溅射半径 {num(t['splash'])}（次目标 65%）")
        if t.get('bigChance'):
            bits.append(f"{int(round(t['bigChance']*100))}% 概率巨型卷心菜：{num(t['bigDamage'])} 伤害、{num(t['bigScale'])} 倍大小、眩晕 {num(t['bigStun'])} 秒（溅射半径 ×{num(t['bigSplashMul'])}）")
    return '；'.join(bits) if bits else '—'


def tower_class(t):
    return f"{t['typeName']} · {t['name']}"


def build_markdown():
    L = []
    L.append('# 绿荫守卫战 · 数值总表（v1.4 · 标准档）')
    L.append('')
    L.append('> 数据直接取自 `js/data.js`，由 `docs/extract_stats.mjs` 抽出；本表没有改动任何游戏数值。'
             '标准档下敌人 HP、击杀金币、近战伤害倍率均为 ×1.00；植物、阿豆、技能不受难度倍率影响。')
    L.append('>')
    L.append('> **v1.4（含平衡修订）**：阿豆生命 **150**，每次攻击有 **25% 概率连续发射 3 颗豌豆**；所有坚果与菜问士兵复活时间统一为 **8 秒**。金穗农庄有 12 个可建塔位与两座只能升级的场景塔：**卷心菜投手塔**位于西路口左侧（攻击间隔 **2 秒**，三阶 20% 巨型卷心菜 100 伤害 / 1.5 倍大小 / 范围眩晕 **0.5 秒**），**菜问塔**位于东路口右侧（三人菜问小队，三阶 40% 连击）。舞王僵尸为 **6000 生命、6 护甲**，每走 **6 秒**停下 1 秒，固定召唤 **3 只橄榄球僵尸 + 3 只史莱姆僵尸**。小史莱姆死亡时自爆，对 52 px 内守卫与阿豆造成 **20 点真实伤害**。基础僵尸生命：普通80 / 路障150 / 疾跑100 / 铁桶300 / 气球100 / 橄榄球500 / 小鬼60；樱桃轰炸 **200 伤害**。')
    L.append('>')
    L.append('> **v1.3 基础**：升级价为原价的 1.5 倍；向日葵产金速率再减半（每次产量不变、周期翻倍）。提前叫波：本波僵尸全部出场后即可叫下一波；最后一只出场后 15 秒内每提前 1 秒奖励 2 金币（立即叫波最多 30），倒计时结束仍未叫波则下一波自动开始且不给奖励。只有第一波前有 15 秒准备，之后没有单独准备阶段。')
    L.append('')
    L.append('**读表口径**')
    L.append('- 金币列写「本阶 / 累计」：本阶是该形态的升级价，累计是基础植物 + 所走路线各阶的总投入（未扣除铲除返还）。')
    L.append('- **直击 DPS** = 单发伤害 × 每轮发数 ÷ 攻击间隔，不计护甲、不计命中延迟与溢出伤害。')
    L.append('- **持续 DPS（含灼烧）** = 直击 DPS + 灼烧每秒伤害（灼烧刷新不叠加、无视护甲，默认目标持续在射程内）。寒冰新星为「每个被命中目标」的 DPS。')
    L.append('- 护甲按「每次命中」减免：实际伤害 = max(1, 原始伤害 − 护甲)。灼烧、藤蔓持续伤害、尖刺反伤无视护甲；普通弹道、溅射、寒冰新星、樱桃轰炸和卫兵攻击都会被护甲减免。')
    L.append('- 溅射/爆炸的次目标通常只受到 65% 伤害（若主目标已死则为 80%）。')
    L.append('')
    L.append('## 1. 难度倍率与初始资源')
    L.append('')
    L.append('| 难度 | 生命 | 初始金币 | 敌人 HP | 敌人近战伤害 | 击杀金币 |')
    L.append('| --- | ---: | ---: | ---: | ---: | ---: |')
    for d in DATA['difficulties']:
        L.append(f"| {d['label']} | {d['lives']} | {d['startGold']} | ×{num(d['enemyHp'])} | ×{num(d['enemyDmg'])} | ×{num(d['goldMul'])} |")
    L.append('')
    L.append('注意：难度倍率只作用于**敌人 HP、敌人近战伤害、击杀金币**。清波奖励、向日葵产金、敌人速度、护甲、数量，以及僵王震荡波的固定 46/55 伤害都不随难度变化。')
    L.append('')
    L.append('## 2. 植物总表')
    L.append('')
    type_titles = {'pea': '豌豆射手系', 'snow': '寒冰射手系', 'sun': '向日葵系'}
    for typ in ('pea', 'snow', 'sun'):
        rows = [t for t in DATA['towers'] if t['type'] == typ]
        L.append(f"### 2.{('pea','snow','sun').index(typ)+1} {type_titles[typ]}")
        L.append('')
        L.append('| 形态 | 路线 / 阶级 | 本阶 / 累计金币 | 射程 | 伤害 × 齐射 | 间隔(秒) | 直击DPS | 持续DPS（含灼烧） | 特殊效果 |')
        L.append('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |')
        for t in rows:
            route = '基础' if t['tier'] == 1 else f"{t['route'].replace('路线', '')} · {t['tierLabel']}"
            dmg = '—' if t['damage'] is None else f"{num(t['damage'])} × {t['shots']}"
            L.append(f"| {t['name']} | {route} | {cost(t)} | {num(t['range'])} | {dmg} | {num(t['interval'])} | {num(t['directDps'])} | {num(t['sustainedDps'])} | {special(t)} |")
        L.append('')
    L.append('补充：向日葵建造后约 1 秒产出第一枚金币，升级后下一次产金最多再等 1 秒，之后按表中周期产出；产金不随难度倍率变化。所有远程植物（包括寒冰新星与火焰/冰瓜/太阳溅射）都能攻击空中僵尸。')
    L.append('')
    L.append('### 2.4 坚果墙 / 菜问塔与三人小队（每人单独计）')
    L.append('')
    L.append('| 形态 | 路线 / 阶级 | 本阶 / 累计金币 | 单人HP | 单人伤害 / 间隔 | 单人DPS | 单人拦截 | 护甲 | 反伤 | 单人震地 | 连击 | 复活(秒) | 面板射程* |')
    L.append('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
    for g in DATA['guards']:
        route = '基础' if g['tier'] == 1 else f"{g['route'].replace('路线', '')} · {g['tierLabel']}"
        thorns = '—' if not g['thornsPct'] else f"{g['thornsPct']}%"
        slam = '—' if not g['slam'] else f"{num(g['slam'])} / {num(g['slamInterval'])}秒"
        combo = f"{g['comboPct']}% 追加普攻" if g.get('comboPct') else '—'
        L.append(f"| {g['name']} | {route} | {num(g['cost'])} / {num(g['cumulative'])} | {num(g['hp'])} | {num(g['damage'])} / {num(g['interval'])}秒 | {num(g['dps'])} | {g['block']} | {num(g['armor'])} | {thorns} | {slam} | {combo} | {num(g['respawn'])} | {num(g['rangeShown'])}* |")
    L.append('')
    sq = DATA['squad']
    L.append(f"* **每座坚果塔或菜问塔有 {sq['count']} 名独立士兵**：坚果单人生命、普通攻击和震地伤害约为旧卫兵的三分之一；每名士兵同一时间只拦截 1 名地面僵尸。点击它们或菜问塔的「设置集结点」后，可在**塔的射程内**、距道路中线不超过 {sq['roadTolerance']} px 的路面上自由指定小队位置；三个队形岗位沿道路间隔 {sq['spacing']} px。")
    L.append(f"* **主动拦截**：每名士兵会主动跑向距自己岗位 {sq['interceptRadius']} px 内最近的无主地面僵尸，靠近到 {sq['engageDistance']} px 后停下近战；无目标时每秒回复 {sq['regenPerSoldier']} HP；各自按「复活」倒计时在塔边重生后再跑回岗位。护甲与反伤比例按单人保留。尖刺反伤按对方本次近战原始伤害的百分比反射（无视护甲）；震地只打地面且半径 68 px、伤害受护甲减免。")
    L.append('* 升级坚果会立刻补满并复活小队三人；所有已叫出的波都清空、清场时也会把三人全部补满、复活并拉回各自的岗位。')
    L.append('')
    L.append('**8 秒复活**：v1.4 起，所有坚果士兵（全部 5 个形态）与全部菜问士兵（3 个形态）倒下后统一 8 秒复活；三档护甲的菜问士兵同样按 8 秒复活。')
    L.append('')
    L.append('### 2.5 金穗农庄场景塔（开局自带，各只有一座，不可建造 / 不可铲除）')
    L.append('')
    L.append('| 场景塔 | 阶级 | 升级金币 | 累计升级金币 | 射程 | 伤害 / 间隔 | 伤害方式 | 特殊机制 |')
    L.append('| --- | --- | ---: | ---: | ---: | ---: | --- | --- |')
    for typ in ('bokchoy', 'cabbage'):
        for t in [x for x in DATA['towers'] if x['type'] == typ]:
            if typ == 'bokchoy':
                g = t['guard']
                dmg = f"{num(g['damage'])} / {num(g['interval'])}秒（单人）"
                way = f"三名菜问士兵主动拦路；单人 HP {num(g['hp'])}、护甲 {num(g['armor'])}"
                extra = f"{g['comboPct']}% 概率额外普攻一次" if g.get('comboPct') else '—'
            else:
                dmg = f"{num(t['damage'])} / {num(t['interval'])}秒"
                way = f"抛射卷心菜，范围溅射半径 {num(t['splash'])}（次目标 65%）"
                extra = f"{int(round(t['bigChance']*100))}% 概率 1.5 倍巨型卷心菜：{num(t['bigDamage'])} 伤害 + 范围眩晕 {num(t['bigStun'])} 秒" if t.get('bigChance') else '—'
            L.append(f"| {t['name']} | {t['tierLabel']} | {'—（开局自带）' if t['tier'] == 1 else str(t['cost'])} | {num(t['cumulative'])} | {num(t['range'])} | {dmg} | {way} | {extra} |")
    L.append('')
    L.append('菜问塔升到二阶需 160 金币、三阶再需 260 金币；卷心菜投手塔升到二阶需 200 金币、三阶再需 300 金币。两座塔 1 级均无升级投入，累计升级金币只统计后续升级费用。位置：**卷心菜投手塔**在西路口左侧 (312, 362)，**菜问塔**在东路口右侧 (1000, 345)；两座塔均为场景塔，不可建造或铲除。')
    L.append('')
    L.append('## 3. 僵尸表（标准档）')
    L.append('')
    L.append('| 僵尸 | HP | 速度(px/s) | 护甲 | 击杀金币 | 漏过扣血 | 近战伤害 / 间隔（DPS） | 特性 |')
    L.append('| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |')
    for e in DATA['enemies']:
        if e['id'] == 'balloon':
            melee = '—'
            trait = '飞行；HP 降到 50% 后气球破裂并落地，从此可被拦截'
        elif e['id'] == 'boss':
            melee = f"{num(e['meleeDamage'])} / {num(e['meleeInterval'])}秒（{num(e['meleeDps'])}）"
            trait = '首领；详见下方机制'
        elif e['id'] == 'slime':
            melee = f"{num(e['meleeDamage'])} / {num(e['meleeInterval'])}秒（{num(e['meleeDps'])}）"
            trait = '死亡后分裂为 2 只小史莱姆；两只小史莱姆各自加入该波总数'
        elif e['id'] == 'slimelet':
            melee = f"{num(e['meleeDamage'])} / {num(e['meleeInterval'])}秒（{num(e['meleeDps'])}）"
            trait = '史莱姆分裂产物；HP 100、伤害 20、速度 80、漏过 1、击杀 8 金、无护甲；死亡自爆（52 px 内对守卫/阿豆 20 真实伤害）'
        elif e['id'] == 'dancer':
            melee = f"{num(e['meleeDamage'])} / {num(e['meleeInterval'])}秒（{num(e['meleeDps'])}）"
            trait = '首领；HP 6000 / 护甲 6；每走 6 秒停下 1 秒，召唤 3 只橄榄球僵尸 + 3 只史莱姆僵尸（详见下方机制）'
        else:
            melee = f"{num(e['meleeDamage'])} / {num(e['meleeInterval'])}秒（{num(e['meleeDps'])}）"
            trait = '地面单位'
        L.append(f"| {e['name']} | {num(e['hp'])} | {num(e['speed'])} | {num(e['armor'])} | {num(e['gold'])} | {num(e['leak'])} | {melee} | {trait} |")
    L.append('')
    L.append('**僵王机甲（标准档）**')
    L.append('- 生命 5200、护甲 8、速度 22 px/s、近战 38/0.9 秒（42.22 DPS，受难度近战倍率影响），击杀 120 金币。')
    L.append('- 生命首次降至 75% / 50% / 25% 时各召唤 4 只小鬼（共 12 只；小鬼单独计入该波总数，击杀金币 3/只）。')
    L.append('- 震荡波：周期 8.6 秒（首次约 7.5 秒），半径 238 px；范围内卫兵受 46 点伤害（受护甲减免）并眩晕 1.5 秒；阿豆受 55 点伤害并眩晕 1.5 秒。**这 46/55 点不随难度缩放。**')
    L.append('- 漏过生命古树扣 30 生命；三档生命上限为 25/20/12，所以僵王到达古树等同直接失败。')
    L.append('')
    L.append('**舞王僵尸（金穗农庄最终首领，标准档）**')
    L.append('- 生命 **6000**、护甲 **6**、速度 22 px/s、近战 38/0.9 秒（42.22 DPS，受难度近战倍率影响），击杀 120 金币；漏过农舍扣 30 生命（三档生命上限 25/20/12，等同直接失败）。')
    L.append('- **跳舞召唤**：每走 **6 秒**会停下 1 秒，固定召唤 **3 只橄榄球僵尸（HP 500、护甲 3）和 3 只史莱姆僵尸（HP 200、每只死亡后各分裂 2 只小史莱姆）**；所有召唤物与分裂小史莱姆都加入该波总数与击杀金币。被拦截、缠住或眩晕期间不计入走 6 秒的计时。')
    L.append('- 舞王有 6 点护甲；樱桃轰炸仍按首领 ×1.25（200 × 1.25 = 250，再受 6 护甲减免），藤蔓缠绕按 Boss 定身时长结算。')
    L.append('')
    L.append('**史莱姆分裂**')
    L.append('- 史莱姆僵尸：HP 200、速度 50、无护甲、近战 10/1 秒、漏过扣 3、击杀 8 金。死亡时原地生成 2 只小史莱姆，并分别加入该波总数（waveStates.total += 2）。')
    L.append('- 小史莱姆僵尸：HP 100、速度 80、无护甲、近战 20/1 秒、漏过扣 1、击杀 8 金；不再分裂。**死亡自爆**：在 52 px 范围内对守卫与阿豆造成 20 点真实伤害（无视守卫护甲；只影响士兵与阿豆，不伤害塔体）。')
    L.append('')
    L.append('其他备注：气球僵尸落地后速度仍是 68 px/s、护甲 0、仍会正常受到减速；所有远程植物与寒冰新星都能打空中，藤蔓缠绕只对地面生效。')
    L.append('')
    L.append('## 4. 阿豆与主动技能')
    L.append('')
    L.append('| 阿豆属性 | 数值 |')
    L.append('| --- | --- |')
    h = DATA['hero']
    L.append(f"| 生命 | {h['maxHp']} |")
    L.append(f"| 普通攻击 | {h['damage']} / {h['interval']} 秒（直击 DPS {num(h['damage']/h['interval'])}，受护甲减免） |")
    L.append(f"| 三连发 | 每次攻击有 {num(h['tripleChance']*100)}% 概率连续射出 {h['tripleCount']} 颗豌豆（每颗 {h['damage']} 伤害、各自受护甲减免），三颗间隔 {num(h.get('tripleDelay', 0.08), 2)} 秒 |")
    L.append(f"| 射程 / 弹速 | {h['range']} px / {h['projectileSpeed']} px/s |")
    L.append(f"| 移动速度 | {h['speed']} px/s |")
    L.append(f"| 拦截 | 静止时自动拦截 45 px 内 1 只地面僵尸；被阻挡的僵尸会近战攻击阿豆 |")
    L.append(f"| 攻击优先级 | **成功拦截时，优先攻击面前被自己拦住的僵尸**，然后才是射程内更靠近终点的其他目标 |")
    L.append(f"| 回复与重生 | 4 秒未受击后每秒回复 {h['regen']} HP；倒下 {h['respawn']} 秒后在起点旁满血重生 |")
    L.append(f"| 费用 | 0 金币；不占塔位 |")
    L.append('')
    L.append('| 主动技能 | 键 / 冷却 | 半径 | 标准档效果 | 备注 |')
    L.append('| --- | --- | ---: | --- | --- |')
    sk = {s['id']: s for s in DATA['skills']}
    L.append(f"| 藤蔓缠绕 | {sk['vine']['key']} / {sk['vine']['cooldown']} 秒 | {sk['vine']['radius']} | 施放瞬间范围内地面僵尸定身 {sk['vine']['rootTime']} 秒（僵王 {sk['vine']['bossRootTime']} 秒），并受到 {sk['vine']['dps']}/秒 × {sk['vine']['rootTime']} 秒伤害（无视护甲） | 对空中无效；只在施放瞬间判定一次，不是持续区域 |")
    L.append(f"| 樱桃轰炸 | {sk['cherry']['key']} / {sk['cherry']['cooldown']} 秒 | {sk['cherry']['radius']} | 延迟 {sk['cherry']['fuse']} 秒后对范围内敌人造成 {sk['cherry']['damage']} 伤害（僵王 ×{num(sk['cherry']['bossMul'])} = {num(sk['cherry']['damage']*sk['cherry']['bossMul'])}） | 爆炸中心固定在点击位置；对空/对地都有效；受护甲减免 |")
    L.append('')
    L.append('只有所有已叫出的波都清空时才清场：所有坚果与菜问士兵立即回满并复活；阿豆若存活回复 15% 最大生命，若已倒下则重生倒计时压到不超过 2.5 秒。第一波准备阶段会继续走技能冷却和向日葵产金倒计时。')
    L.append('')
    L.append('## 5. 波次与经济（标准档）')
    L.append('')
    L.append('### 5.1 晨露小径（10 波）')
    L.append('')
    L.append('| 波次 | 名称 | 初始数量 | 僵王增援 | 清波奖励 | 击杀金币（含增援） | 该波可得金币 | 构成 |')
    L.append('| ---: | --- | ---: | ---: | ---: | ---: | ---: | --- |')
    for w in DATA['waves']:
        comp = '、'.join(f"{c['name']}×{c['count']}" for c in w['composition'])
        if w['summoned']:
            comp += f"（另 + 小鬼×{w['summoned']}）"
        L.append(f"| {w['wave']} | {w['name']} | {w['count']} | {w['summoned'] or '—'} | {w['bonus']} | {w['killGoldAll']} | {w['totalGoldAll']} | {comp} |")
    T = DATA['totals']
    L.append(f"| **合计** | — | **{T['countInitial']}** | **{T['summonedTotal']}** | **{T['bonusTotal']}** | **{T['killGoldAll']}** | **{T['totalGoldAll']}** | 共 {T['countTotal']} 只（初始 {T['countInitial']} + 小鬼 {T['summonedTotal']}） |")
    L.append('')
    L.append(f"标准档把全部 {T['countTotal']} 只僵尸击杀、并拿到所有清波奖励，基础金币流为：初始 {T['startGoldNormal']} + 击杀 {T['killGoldAll']} + 清波 {T['bonusTotal']} = **{T['availableWithoutSunflowerNormal']} 金币**（不含向日葵产金）。击杀金币随难度倍率，清波奖励不随难度倍率。")
    L.append('')
    farm = DATA['levels'][1]
    FT = farm['totals']
    L.append('### 5.2 金穗农庄（12 波）')
    L.append('')
    L.append('| 波次 | 名称 | 初始数量 | 小史莱姆 | 舞王召唤链 | 清波奖励 | 击杀金币（含分裂/召唤） | 该波可得金币 | 构成 |')
    L.append('| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |')
    for w in farm['waves']:
        comp = '、'.join(f"{c['name']}×{c['count']}" for c in w['composition'])
        if w['slimeChildren']:
            comp += f"（另 + 小史莱姆×{w['slimeChildren']}）"
        summonChain = (w['summoned'] or 0) + (w.get('summonChildren') or 0)
        if w['summoned']:
            comp += f"（另 + 舞王召唤×{w['summoned']} + 其分裂小史莱姆×{w.get('summonChildren', 0)}）"
        L.append(f"| {w['wave']} | {w['name']} | {w['count']} | {w['slimeChildren'] or '—'} | {summonChain or '—'} | {w['bonus']} | {w['killGoldAll']} | {w['totalGoldAll']} | {comp} |")
    FTchain = (FT.get('summonedTotal') or 0) + (FT.get('summonChildrenTotal') or 0)
    L.append(f"| **合计** | — | **{FT['countInitial']}** | **{FT['slimeChildrenTotal']}** | **{FTchain}** | **{FT['bonusTotal']}** | **{FT['killGoldAll']}** | **{FT['totalGoldAll']}** | 共 {FT['countTotal']} 只（初始 {FT['countInitial']} + 初始史莱姆分裂 {FT['slimeChildrenTotal']} + 舞王召唤链 {FTchain}） |")
    L.append('')
    L.append(f"金穗农庄标准档基础金币流约为：初始 {FT['startGoldNormal']} + 击杀 {FT['killGoldAll']} + 清波 {FT['bonusTotal']} = **{FT['availableWithoutSunflowerNormal']} 金币**（不含向日葵产金）。其中舞王按沿最长路线最多约 10 轮（每轮 3 只橄榄球 + 3 只史莱姆，及 3 只史莱姆各分裂 2 只小史莱姆）估算；实际金币随击杀时机浮动。两座场景塔开局自带。")
    L.append('')
    L.append('节奏参数：第一波开始前有 15 秒准备，之后没有单独的准备阶段。当前波全部僵尸出场后开始 15 秒叫波奖励窗；窗口倒计时结束若还没有手动叫波，下一波自动开始。一波必须把已出场和后续出场的僵尸（含僵王增援）全部击杀或漏完才算清空，并发放该波清波奖励。')
    L.append('')
    L.append('**提前叫波与波次叠加**：当前波所有僵尸都已出场（出场进度已到 100%）后，右下角按钮会亮起「全部出场 · 提前叫波」。此时即使场上还有僵尸也可以叫下一波：未清完的僵尸继续留在场上，新一波的出场计划同时启动；HUD 会显示「场上 N 波 · 剩余 M 只僵尸」。奖励按最后一只僵尸出场后的时间计算：15 秒奖励窗内每提前 1 秒 +2 金币，窗口起始即叫最多 +30 金币；倒计时结束时仍未叫波，下一波会自动开始且不给奖励。只有第一波前有 15 秒准备，之后没有单独的准备阶段：即便当前波已清空，也沿用当前波剩余的奖励窗，倒计时结束自动出下一波（或玩家在窗内提前叫波拿剩余奖励）。每波清空各自照常发清波奖励；所有已叫出的波都清空时才清场并恢复守卫/阿豆，再等奖励窗结束自动出下一波或直接提前叫下一波。最终一波全部清空后直接结算胜利。')
    L.append('')
    L.append('## 6. 几个容易影响手感的机制点')
    L.append('')
    gold3 = next(t for t in DATA['towers'] if t['type'] == 'sun' and t['branchId'] == 'gold' and t['tier'] == 3)
    rapid3 = next(t for t in DATA['towers'] if t['type'] == 'pea' and t['branchId'] == 'rapid' and t['tier'] == 3)
    fire3 = next(t for t in DATA['towers'] if t['type'] == 'pea' and t['branchId'] == 'fire' and t['tier'] == 3)
    L.append(f"1. **坚果 / 菜问塔的射程决定集结点范围**：点击「设置集结点」后，只能把三人小队放到射程内的道路上；每名士兵从自己的岗位主动拦截 {sq['interceptRadius']} px 内的无主僵尸，一人一只。")
    L.append(f"2. **经济滚雪球速度**：黄金路线三阶「太阳女皇」累计 {gold3['cumulative']} 金币，稳定产 {num(gold3['coinAmount'])}/{num(gold3['coinInterval'])} 秒 ≈ {num(gold3['coinPerSec'], 3)} 金/秒，静态回本约 {round(gold3['cumulative'] / gold3['coinPerSec'])} 秒（还没算首次 1 秒产金和升级重置产金计时带来的提前收益）。标准档中全部击杀与清波奖励也只有 {T['totalGoldAll']} 金币。")
    L.append(f"3. **机枪 vs 烈焰的分工**：三阶机枪 {rapid3['cumulative']} 金、{num(rapid3['directDps'])} 单目标 DPS；三阶烈焰 {fire3['cumulative']} 金、{num(fire3['directDps'])} 直击 + {num(fire3['burnDps'])}/秒灼烧 = {num(fire3['sustainedDps'])} 持续 DPS，并有 {num(fire3['splash'])} px 溅射与破甲灼烧。打低甲单体时机枪更高，打高甲/扎堆时烈焰更高。")
    L.append('4. **升级能刷新战斗节奏**：升级后下一次攻击最多等 0.2 秒、下一次产金最多等 1 秒；坚果 / 菜问塔升级会立刻回满并复活小队三人。点击升级选项后升级面板会自动关闭，避免遮挡战场。')
    L.append('5. **难度倍率边界**：只有敌人 HP、近战伤害、击杀金币吃倍率；清波奖励、向日葵产金、僵王震荡波、敌人速度/护甲/数量都不变。')
    L.append('6. **v1.3 升级价与产金**：升级价沿用 v1.2 的 1.5 倍（v1.1 的 1.5 倍并取整），建造价保持不变。向日葵产金速率再减半：每次产量不变，周期为——基础 4/18 秒、黄金二阶 7/16 秒、太阳女皇 12/14 秒、灼日二阶 2/20 秒、太阳女王 3/20 秒（各为 v1.2 周期的两倍）；产金不随难度倍率变化。')
    L.append('7. **提前叫波**：最后一只僵尸出场后 15 秒内，每提前 1 秒奖励 2 金币，最高 30；倒计时结束仍未叫波，下一波自动开始且不给奖励。只有第一波前有 15 秒准备，之后没有准备阶段（清场后也继续走当前波的奖励窗）。场上多波并存时进度按所有未清空波次合计；只有全部已叫波清空才清场并恢复守卫/阿豆。')
    L.append(f"8. **v1.4 阿豆**：生命 150、普通攻击 {h['damage']}/{h['interval']} 秒；每次攻击有 {num(h['tripleChance']*100)}% 概率连续射出 {h['tripleCount']} 颗豌豆。三颗都追踪同一个目标；目标提前倒下时后续豌豆会转向其他仍在射程内的目标。")
    L.append('9. **v1.4 统一复活**：所有坚果士兵与菜问士兵的复活时间都是 8 秒，不再随分支变化。')
    L.append('10. **v1.4 场景塔**：金穗农庄开局自带 1 座卷心菜投手塔（西路口左侧）与 1 座菜问塔（东路口右侧），各只能升级两次，不能建造/铲除。菜问塔三阶连击在每次普通攻击后独立掷 40%；卷心菜投手塔每 2 秒攻击一次，三阶的巨型卷心菜概率为 20%，命中后 100 伤害、1.5 倍大小，并让范围内所有被溅射到的僵尸眩晕 0.5 秒（溅射半径 ×1.5）。')
    L.append('11. **v1.4 舞王**：6000 生命、6 护甲；每走 6 秒停下 1 秒，固定召唤 3 只橄榄球僵尸和 3 只史莱姆僵尸；舞姿期间不移动，被控制/拦截时不计入“走 6 秒”。3 只史莱姆各自死亡后再分裂 2 只小史莱姆；小史莱姆死亡时会自爆。所有召唤物和分裂体都会加入当前波总数。')
    L.append('12. **v1.4 平衡修订**：普通/路障/疾跑/铁桶/气球/橄榄球/小鬼生命分别改为 **80 / 150 / 100 / 300 / 100 / 500 / 60**；樱桃轰炸改为 **200 伤害**（对首领仍 ×1.25）。小史莱姆死亡自爆：52 px 内对守卫与阿豆造成 **20 点真实伤害**（无视守卫护甲，不伤害塔体）。')
    L.append('')
    L.append('---')
    L.append('')
    L.append('配套文件：[数值表.xlsx](数值表.xlsx) ｜ [stats-data.json](stats-data.json) ｜ [提取脚本 extract_stats.mjs](extract_stats.mjs)')
    return '\n'.join(L) + '\n'


def build_xlsx():
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter

    wb = Workbook()
    ws = wb.active
    ws.title = '01 总览'
    dark = '2E2217'
    green = '466B3C'
    gold = 'F4D580'
    cream = 'FBF0CE'
    ink = '332417'
    thin = Side(style='thin', color='BDA67D')
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    head_fill = PatternFill('solid', fgColor=green)
    title_fill = PatternFill('solid', fgColor=dark)
    sub_fill = PatternFill('solid', fgColor=gold)
    alt_fill = PatternFill('solid', fgColor='F6E8BF')

    def title(ws, text, ncols, row=1):
        ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=ncols)
        c = ws.cell(row=row, column=1, value=text)
        c.font = Font(name='Microsoft YaHei', size=15, bold=True, color='FFF1C8')
        c.fill = title_fill
        c.alignment = Alignment(horizontal='left', vertical='center')
        ws.row_dimensions[row].height = 28

    def header(ws, row, values):
        for j, val in enumerate(values, 1):
            c = ws.cell(row=row, column=j, value=val)
            c.font = Font(name='Microsoft YaHei', size=10, bold=True, color='FFF4D0')
            c.fill = head_fill
            c.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
            c.border = border
        ws.row_dimensions[row].height = 34

    def style_rows(ws, start_row, end_row, ncols, wrap_cols=()):
        for r in range(start_row, end_row + 1):
            for cidx in range(1, ncols + 1):
                c = ws.cell(row=r, column=cidx)
                c.border = border
                c.font = Font(name='Microsoft YaHei', size=10, color=ink, bold=(r == end_row and ws.cell(row=r, column=1).value == '合计'))
                c.alignment = Alignment(vertical='center', wrap_text=(cidx in wrap_cols))
                if (r - start_row) % 2 == 1:
                    c.fill = alt_fill

    def widths(ws, vals):
        for i, w in enumerate(vals, 1):
            ws.column_dimensions[get_column_letter(i)].width = w

    # ---- overview ----
    title(ws, '绿荫守卫战 · 数值总表（v1.4 · 标准档）', 6)
    ws.cell(row=2, column=1, value='数据取自 js/data.js；标准档下敌人 HP、近战伤害、击杀金币倍率为 ×1.00。以下所有敌人与植物数值均为标准档。').font = Font(name='Microsoft YaHei', size=10, color=ink)
    ws.merge_cells('A2:F2')
    header(ws, 4, ['难度', '生命', '初始金币', '敌人 HP', '敌人近战伤害', '击杀金币倍率'])
    for i, d in enumerate(DATA['difficulties'], 5):
        vals = [d['label'], d['lives'], d['startGold'], f"×{num(d['enemyHp'])}", f"×{num(d['enemyDmg'])}", f"×{num(d['goldMul'])}"]
        for j, v in enumerate(vals, 1):
            ws.cell(row=i, column=j, value=v)
    style_rows(ws, 5, 7, 6)
    ws.cell(row=9, column=1, value='难度倍率只作用于：敌人 HP、敌人近战伤害、击杀金币。清波奖励、向日葵产金、敌人速度/护甲/数量、僵王震荡波的固定 46/55 伤害均不随难度变化。').font = Font(name='Microsoft YaHei', size=10, color=ink)
    ws.merge_cells('A9:F9'); ws.row_dimensions[9].height = 28
    ws.cell(row=10, column=1, value='方括号 ★ 的完整口径、卫兵机制、阿豆技能和波次经济详见「07 机制与备注」及各分表。').font = Font(name='Microsoft YaHei', size=10, color='6E573A')
    ws.merge_cells('A10:F10')
    widths(ws, [16, 12, 14, 14, 18, 16])

    # ---- plants ----
    ws = wb.create_sheet('02 植物总表')
    title(ws, '植物与场景塔总表（4 种植物 20 形态 + 2 座场景塔 6 形态；标准档）', 13)
    header(ws, 3, ['植物系', '形态', '路线', '阶级', '本阶金币', '累计金币', '射程', '伤害', '齐射数', '间隔(秒)', '直击DPS', '持续DPS(含灼烧)', '特殊效果'])
    r = 4
    for t in DATA['towers']:
        squad = t['type'] in ('nut', 'bokchoy')
        vals = [t['typeName'], t['name'], t['route'], t['tierLabel'], t['cost'], t['cumulative'], t['range'],
                t['damage'] if not squad else '—', t['shots'] if not squad else '—',
                t['interval'] if not squad else '—',
                t['directDps'] if not squad else '—', t['sustainedDps'] if not squad else '—',
                special(t) if not squad else f"三人小队；详见「03 坚果卫兵」"]
        for j, v in enumerate(vals, 1):
            ws.cell(row=r, column=j, value=v)
        r += 1
    style_rows(ws, 4, r - 1, 13, wrap_cols=(2, 3, 13))
    ws.freeze_panes = 'A4'
    ws.auto_filter.ref = f'A3:M{r-1}'
    widths(ws, [13, 17, 13, 8, 10, 10, 8, 8, 8, 10, 10, 13, 58])
    ws.cell(row=r + 1, column=1, value='DPS 为忽略护甲、无溢出、持续输出的理论值；灼烧持续DPS=直击DPS+每秒灼烧。新星DPS为每个被命中目标。坚果墙/菜问塔的射程限制可设置集结点的范围。菜问塔与卷心菜投手塔是场景塔，1 级金币 0 为开局自带，累计金币仅统计后续升级。')
    ws.merge_cells(start_row=r + 1, start_column=1, end_row=r + 1, end_column=13)

    # ---- guards ----
    ws = wb.create_sheet('03 坚果卫兵')
    title(ws, '坚果墙 / 菜问塔与三人小队（每名士兵单独计；复活统一 8 秒）', 16)
    header(ws, 3, ['形态', '路线', '阶级', '本阶金币', '累计金币', '单人HP', '单人伤害', '攻击间隔(秒)', '单人DPS', '单人拦截', '护甲'])
    r = 4
    for g in DATA['guards']:
        for j, v in enumerate([g['name'], g['route'], g['tierLabel'], g['cost'], g['cumulative'], g['hp'], g['damage'], g['interval'], g['dps'], g['block'], g['armor']], 1):
            ws.cell(row=r, column=j, value=v)
        ws.cell(row=r, column=12, value=g['thornsPct'] or '—')
        ws.cell(row=r, column=13, value=f"{g['slam']} / {g['slamInterval']}秒" if g['slam'] else '—')
        ws.cell(row=r, column=14, value=g['respawn'])
        ws.cell(row=r, column=15, value=g['rangeShown'])
        ws.cell(row=r, column=16, value=f"{g['comboPct']}% 追加普攻" if g.get('comboPct') else '—')
        r += 1
    # add missing headers for columns 12..16
    for cidx, val in [(12, '反伤'), (13, '震地(伤害/周期)'), (14, '复活(秒)'), (15, '面板射程*'), (16, '连击')]:
        c = ws.cell(row=3, column=cidx, value=val)
        c.font = Font(name='Microsoft YaHei', size=10, bold=True, color='FFF4D0'); c.fill = head_fill
        c.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True); c.border = border
    style_rows(ws, 4, r - 1, 16, wrap_cols=(1,))
    ws.freeze_panes = 'A4'; ws.auto_filter.ref = f'A3:P{r-1}'
    widths(ws, [17, 14, 8, 10, 10, 10, 11, 13, 11, 10, 8, 10, 18, 10, 12, 16])
    sq = DATA['squad']
    ws.cell(row=r + 1, column=1, value=f"* 每塔 {sq['count']} 名独立士兵；坚果单人生命/攻击/震地伤害约为旧卫兵的三分之一，护甲与反伤比例按单人保留；菜问士兵为单独设定（见 2.5）。点击「设置集结点」可把小队放到射程内、距道路中线≤{sq['roadTolerance']}px 的道路上；队形岗位沿道路间隔 {sq['spacing']}px。每人主动拦截岗位 {sq['interceptRadius']}px 内最近无主地面僵尸，一人只拦一只，靠近至 {sq['engageDistance']}px 后停下；无目标每秒回 {sq['regenPerSoldier']}HP；各自复活。反伤按本次近战原始伤害的百分比、无视护甲；震地半径 68px、仅地面、受护甲减免。升级立刻回满/复活三人；清波同样回满并回到岗位。v1.4：全部坚果/菜问士兵复活时间统一 8 秒。")
    ws.merge_cells(start_row=r + 1, start_column=1, end_row=r + 1, end_column=16)
    ws.cell(row=r + 1, column=1).alignment = Alignment(wrap_text=True, vertical='center')
    ws.row_dimensions[r + 1].height = 40

    # ---- enemies ----
    ws = wb.create_sheet('04 僵尸')
    title(ws, '僵尸表（标准档）', 9)
    header(ws, 3, ['僵尸', 'HP', '速度(px/s)', '护甲', '击杀金币', '漏过扣血', '近战伤害', '攻击间隔(秒)', '近战DPS / 特性'])
    r = 4
    for e in DATA['enemies']:
        vals = [e['name'], e['hp'], e['speed'], e['armor'], e['gold'], e['leak'], e['meleeDamage'] or '—', e['meleeInterval'] or '—', e['meleeDps'] or '—']
        for j, v in enumerate(vals, 1):
            ws.cell(row=r, column=j, value=v)
        if e['id'] == 'balloon':
            ws.cell(row=r, column=10, value='飞行；HP≤50% 破裂落地，落地后可被拦截（速度仍 68）')
        elif e['id'] == 'boss':
            ws.cell(row=r, column=10, value='首领；每 8.6秒震荡波；75/50/25% 各召唤 4 小鬼；漏过扣30=直接失败')
        elif e['id'] == 'slime':
            ws.cell(row=r, column=10, value='死亡后分裂为 2 只小史莱姆；两只都加入该波总数')
        elif e['id'] == 'slimelet':
            ws.cell(row=r, column=10, value='史莱姆分裂产物；HP100、伤害20、速度80、漏过1、击杀8金、无护甲；死亡自爆：52px内对守卫/阿豆20真实伤害')
        elif e['id'] == 'dancer':
            ws.cell(row=r, column=10, value='舞王：HP6000/护甲6；每走6秒停下1秒，固定召唤3只橄榄球僵尸+3只史莱姆僵尸（加入该波总数）')
        else:
            ws.cell(row=r, column=10, value='地面单位')
        r += 1
    c = ws.cell(row=3, column=10, value='特性'); c.font = Font(name='Microsoft YaHei', size=10, bold=True, color='FFF4D0'); c.fill = head_fill; c.border = border; c.alignment = Alignment(horizontal='center', vertical='center')
    style_rows(ws, 4, r - 1, 10, wrap_cols=(1, 10))
    ws.freeze_panes = 'A4'; ws.auto_filter.ref = f'A3:J{r-1}'
    widths(ws, [15, 9, 12, 8, 11, 11, 11, 13, 13, 64])
    notes = [
        '僵王机甲：HP 5200 / 护甲 8 / 速度 22 / 近战 38（间隔0.9秒）/ 击杀120金 / 漏过30生命。',
        '震荡波：周期8.6秒（首次约7.5秒），半径238；范围内卫兵46点（受护甲）并眩晕1.5秒，阿豆55点并眩晕1.5秒。这两项伤害不随难度缩放。',
        '阈值召唤：生命首次<=75%、<=50%、<=25%时，各召唤4只小鬼（共12只）；小鬼不计入初始26只，但会加入该波总数。',
        '舞王僵尸：HP6000 / 护甲6 / 速度22 / 近战38（0.9秒）/ 击杀120金 / 漏过30生命。每走6秒停下1秒，固定召唤3只橄榄球僵尸和3只史莱姆僵尸；被控制/拦截期间不计入6秒计时。',
        '史莱姆僵尸：HP200 / 速度50 / 护甲0 / 近战10·每秒 / 漏过3 / 击杀8金；死亡分裂为2只小史莱姆。小史莱姆：HP100 / 速度80 / 近战20·每秒 / 漏过1 / 击杀8金 / 无护甲；死亡时在52px内对守卫与阿豆自爆造成20点真实伤害。',
        '气球僵尸：初始飞行；HP<=50%汽球破裂并落地，air=false后可被卫兵/阿豆阻挡、可被藤蔓缠绕，速度仍为68。'
    ]
    for k, note in enumerate(notes):
        ws.cell(row=r + 1 + k, column=1, value=note)
        ws.merge_cells(start_row=r + 1 + k, start_column=1, end_row=r + 1 + k, end_column=10)

    # ---- hero + skills ----
    ws = wb.create_sheet('05 英雄与技能')
    title(ws, '阿豆与两个主动技能', 5)
    h = DATA['hero']
    header(ws, 3, ['阿豆属性', '数值', '', '', ''])
    hero_rows = [
        ('生命', h['maxHp']),
        ('普通攻击', f"{h['damage']} / {h['interval']} 秒（直击DPS {num(h['damage']/h['interval'])}，受护甲）"),
        ('三连发', f"每次攻击有 {num(h['tripleChance']*100)}% 概率连续射出 {h['tripleCount']} 颗豌豆（每颗 {h['damage']} 伤害、受护甲）；三颗各自追踪，目标提前死亡则重新选择射程内目标"),
        ('射程 / 弹速', f"{h['range']} px / {h['projectileSpeed']} px/s"),
        ('移动速度', f"{h['speed']} px/s"),
        ('拦截', '静止时自动拦截45px内1只地面僵尸；成功拦截时优先攻击面前被自己拦住的僵尸；被阻挡的僵尸近战攻击阿豆'),
        ('回复 / 重生', f"4秒未受击后每秒回{h['regen']} HP；倒下{h['respawn']}秒后在起点旁满血重生"),
        ('费用', '0金币；不占塔位')
    ]
    r = 4
    for k, v in hero_rows:
        ws.cell(row=r, column=1, value=k); ws.cell(row=r, column=2, value=v)
        r += 1
    style_rows(ws, 4, r - 1, 2, wrap_cols=(1, 2))
    ws.merge_cells('B4:E4'); ws.merge_cells('B5:E5'); ws.merge_cells('B6:E6'); ws.merge_cells('B7:E7'); ws.merge_cells('B8:E8'); ws.merge_cells('B9:E9'); ws.merge_cells('B10:E10'); ws.merge_cells('B11:E11')
    r += 1
    header(ws, r, ['主动技能', '键 / 冷却', '半径', '效果（标准档）', '备注'])
    skills = {s['id']: s for s in DATA['skills']}
    r += 1
    ws.cell(row=r, column=1, value='藤蔓缠绕'); ws.cell(row=r, column=2, value=f"Q / {skills['vine']['cooldown']}秒"); ws.cell(row=r, column=3, value=skills['vine']['radius'])
    ws.cell(row=r, column=4, value=f"施放瞬间范围内地面僵尸定身{skills['vine']['rootTime']}秒（僵王{skills['vine']['bossRootTime']}秒），并受到{skills['vine']['dps']}/秒 × {skills['vine']['rootTime']}秒伤害（无视护甲）")
    ws.cell(row=r, column=5, value='对空中无效；只判定一次，不是持续区域')
    r += 1
    ws.cell(row=r, column=1, value='樱桃轰炸'); ws.cell(row=r, column=2, value=f"E / {skills['cherry']['cooldown']}秒"); ws.cell(row=r, column=3, value=skills['cherry']['radius'])
    ws.cell(row=r, column=4, value=f"延迟{skills['cherry']['fuse']}秒后对范围内敌人造成{skills['cherry']['damage']}伤害（僵王×{num(skills['cherry']['bossMul'])}={num(skills['cherry']['damage']*skills['cherry']['bossMul'])}）")
    ws.cell(row=r, column=5, value='爆炸中心固定在点击位置；对空/对地均有效；受护甲减免')
    style_rows(ws, r - 1, r, 5, wrap_cols=(1, 2, 4, 5))
    ws.row_dimensions[r - 1].height = 44; ws.row_dimensions[r].height = 44
    widths(ws, [16, 16, 8, 62, 40])

    # ---- waves ----
    ws = wb.create_sheet('06 波次与经济')
    title(ws, '波次与经济（标准档）', 9)
    header(ws, 3, ['波次', '名称', '初始数量', '僵王增援（小鬼）', '清波奖励', '击杀金币（含增援）', '该波可得金币', '构成', ''])
    r = 4
    for w in DATA['waves']:
        comp = '、'.join(f"{c['name']}×{c['count']}" for c in w['composition'])
        if w['summoned']:
            comp += f"（另+小鬼×{w['summoned']}）"
        vals = [w['wave'], w['name'], w['count'], w['summoned'] or '—', w['bonus'], w['killGoldAll'], w['totalGoldAll'], comp, '']
        for j, v in enumerate(vals, 1):
            ws.cell(row=r, column=j, value=v)
        r += 1
    T = DATA['totals']
    vals = ['合计', '—', T['countInitial'], T['summonedTotal'], T['bonusTotal'], T['killGoldAll'], T['totalGoldAll'], f"初始{T['countInitial']}+小鬼{T['summonedTotal']}={T['countTotal']}只", '']
    for j, v in enumerate(vals, 1):
        ws.cell(row=r, column=j, value=v)
    style_rows(ws, 4, r, 9, wrap_cols=(2, 8))
    for cidx in range(1, 10):
        ws.cell(row=r, column=cidx).font = Font(name='Microsoft YaHei', size=10, bold=True, color=ink)
    ws.freeze_panes = 'A4'; ws.auto_filter.ref = f'A3:I{r-1}'
    widths(ws, [8, 15, 10, 17, 11, 19, 14, 62, 2])
    ws.cell(row=r + 2, column=1, value=f"全部击杀并拿满清波奖励：初始{T['startGoldNormal']} + 击杀{T['killGoldAll']} + 清波{T['bonusTotal']} = {T['availableWithoutSunflowerNormal']} 金币（不含向日葵、未计提前开波奖励，因为提前开波无额外奖励）。")
    ws.merge_cells(start_row=r + 2, start_column=1, end_row=r + 2, end_column=8)
    ws.cell(row=r + 3, column=1, value='只有第一波前有15秒准备，之后没有单独准备阶段。当前波全部僵尸出场后开始15秒叫波奖励窗；倒计时结束仍未叫波则下一波自动开始。第一波准备阶段仍走技能冷却与向日葵产金。击杀金币随难度倍率；清波奖励与向日葵产金固定。')
    ws.merge_cells(start_row=r + 3, start_column=1, end_row=r + 3, end_column=8)

    # ---- level 2 waves ----
    ws = wb.create_sheet('06B 金穗农庄')
    title(ws, '金穗农庄波次与经济（12 波；标准档）', 9)
    header(ws, 3, ['波次', '名称', '初始数量', '小史莱姆', '舞王召唤链', '清波奖励', '击杀金币（含分裂/召唤）', '该波可得金币', '构成'])
    farm = DATA['levels'][1]
    FT = farm['totals']
    r = 4
    for w in farm['waves']:
        comp = '、'.join(f"{c['name']}×{c['count']}" for c in w['composition'])
        if w['slimeChildren']:
            comp += f"（另+小史莱姆×{w['slimeChildren']}）"
        if w['summoned']:
            comp += f"（另+舞王召唤×{w['summoned']} + 其分裂小史莱姆×{w.get('summonChildren', 0)}）"
        summonChain = (w['summoned'] or 0) + (w.get('summonChildren') or 0)
        vals = [w['wave'], w['name'], w['count'], w['slimeChildren'] or '—', summonChain or '—', w['bonus'], w['killGoldAll'], w['totalGoldAll'], comp]
        for j, v in enumerate(vals, 1):
            ws.cell(row=r, column=j, value=v)
        r += 1
    FTchain = (FT.get('summonedTotal') or 0) + (FT.get('summonChildrenTotal') or 0)
    vals = ['合计', '—', FT['countInitial'], FT['slimeChildrenTotal'], FTchain, FT['bonusTotal'], FT['killGoldAll'], FT['totalGoldAll'], f"初始{FT['countInitial']}+初始小史莱姆{FT['slimeChildrenTotal']}+舞王召唤链{FTchain}={FT['countTotal']}只"]
    for j, v in enumerate(vals, 1):
        ws.cell(row=r, column=j, value=v)
    style_rows(ws, 4, r, 9, wrap_cols=(2, 9))
    for cidx in range(1, 10):
        ws.cell(row=r, column=cidx).font = Font(name='Microsoft YaHei', size=10, bold=True, color=ink)
    ws.freeze_panes = 'A4'; ws.auto_filter.ref = f'A3:I{r-1}'
    widths(ws, [8, 15, 10, 12, 12, 11, 21, 15, 70])
    ws.cell(row=r + 2, column=1, value=f"金穗农庄基础金币流（含舞王召唤链估算）：初始{FT['startGoldNormal']} + 击杀{FT['killGoldAll']} + 清波{FT['bonusTotal']} = {FT['availableWithoutSunflowerNormal']} 金币（不含向日葵）。舞王每走6秒停1秒，固定召唤3只橄榄球+3只史莱姆；此处按最长路线最多约10轮（并计小史莱姆分裂）估算，实际随击杀时机浮动。")
    ws.merge_cells(start_row=r + 2, start_column=1, end_row=r + 2, end_column=9)
    ws.cell(row=r + 3, column=1, value='两座场景塔开局自带且不可建造/铲除；卷心菜投手塔在西路口左侧、升级 200→300，菜问塔在东路口右侧、升级 160→260。史莱姆死亡后生成的 2 只小史莱姆、舞王每次召唤的 3 只橄榄球+3 只史莱姆及其小史莱姆都会加入当前波总数。')
    ws.merge_cells(start_row=r + 3, start_column=1, end_row=r + 3, end_column=9)

    # ---- notes ----
    ws = wb.create_sheet('07 机制与备注')
    title(ws, '机制与读表备注', 2)
    header(ws, 3, ['主题', '说明'])
    notes = [
        ('DPS口径', '直击DPS = 伤害×齐射数÷间隔（不计护甲、命中延迟、溢出伤害）。持续DPS（含灼烧）=直击DPS+灼烧每秒；灼烧刷新不叠加、4秒或3秒内持续、无视护甲。新星DPS按每个被命中目标计。'),
        ('护甲', '每次命中实际伤害=max(1,原始伤害−护甲)。灼烧/藤蔓持续伤害/尖刺反伤无视护甲；普通弹道、溅射、寒冰新星、樱桃轰炸、卫兵攻击受护甲减免。'),
        ('溅射', '范围爆炸对次目标造成65%伤害；若主目标已死（弹道继续落到最后位置），则所有命中目标按80%。'),
        ('坚果三人小队', '每塔3名独立士兵；单人HP/攻击/震地伤害约为旧卫兵1/3，护甲与反伤比例按单人保留。射程限制可行集结点；点击设置集结点后，只能在射程内且距道路中线≤22px处设置，队形间隔20px。每人主动拦截岗位62px内最近的无主地面僵尸，一人只拦一只；靠近到17px后停下，无目标每秒回3HP；各自按复活时间重生，再回岗位。升级立刻回满/复活三人；清波同样回满并拉回岗位。'),
        ('升级刷新', '升级后塔的下次攻击≤0.2秒、下次产金≤1秒；升坚果立即回满并复活小队三人。'),
        ('向日葵首产', '向日葵建造后1秒产出第一枚金币；升级后下一次产金最多再等1秒；之后按表中周期。准备阶段也会继续产金。'),
        ('清波奖励', '每波在全部出场/增援/分裂/召唤僵尸都击杀或漏完后清空并单独发清波奖励。所有已叫出的波都清空时才清场：坚果/菜问小队三人回满/复活并回到岗位；阿豆存活时回复15%最大生命，若已死则重生倒计时压到≤2.5秒。'),
        ('难度边界', '难度倍率只影响敌人HP、近战伤害、击杀金币；清波奖励、向日葵产金、敌人速度/护甲/数量、僵王震荡波固定46/55不随难度变化；舞王与史莱姆的召唤/分裂数量也不变。'),
        ('空中', '所有远程植物（含新星、溅射）和樱桃轰炸可打空中；藤蔓缠绕与坚果卫兵只对地面；气球落地后速度仍68、可被拦截。'),
        ('准备阶段', '只有第一波开始前有15秒准备（可手动开始第一波，无额外奖励）；之后不再有单独准备阶段。每波僵尸全部出场后开始15秒叫波奖励窗，倒计时结束仍未叫波则下一波自动开始。第一波准备阶段技能冷却和向日葵产金仍计时。'),
        ('僵王', 'HP5200、护甲8、速度22、近战38/0.9秒；生命首次≤75%、≤50%、≤25%时各召唤4只小鬼（共12只，加入该波总数）；每8.6秒震荡波（首次约7.5秒），半径238，卫兵46（受护甲）+眩晕1.5秒，阿豆55+眩晕1.5秒；漏过扣30=直接失败。'),
        ('阿豆', 'HP150、攻击26/0.7秒（直击37.14 DPS，受护甲）、25%概率三连发（3颗，每颗26伤害）、射程165、移速138、弹速660；静止时自动拦截45px内1只地面僵尸，成功拦截时优先攻击面前被自己拦住的僵尸；4秒未受击后每秒回12；倒下12秒后在起点旁满血重生；无金币费用。'),
        ('技能', '藤蔓缠绕：Q/18秒，半径125，定身2.2秒（僵王1.1秒），14/秒×2.2秒（无视护甲，总30.8），只判定施放瞬间范围内地面敌人。樱桃轰炸：E/36秒，半径150，0.5秒引信，200伤害（僵王×1.25=250，再受护甲减免），对空/对地、受护甲。'),
        ('经济参照', '晨露小径标准档：全歼266只（含12只僵王小鬼）且拿满清波奖励：初始280 + 击杀2702 + 清波430 = 3412金币。金穗农庄标准档：约773只（初始441 + 初始史莱姆分裂212 + 舞王最多约10轮召唤链120，其中含召唤史莱姆所分裂的小史莱姆60）且拿满清波奖励：初始280 + 击杀约7146 + 清波554 = 约7980金币（不含向日葵；实际随击杀时机浮动）。'),
        ('v1.3 升级价与产金', '建造价不变；所有升级价为旧价×1.5并取整。向日葵产金速率再减半（每次产量不变、周期×2）：基础4/18秒、黄金二阶7/16秒、太阳女皇12/14秒、灼日二阶2/20秒、太阳女王3/20秒。产金不随难度倍率变化。'),
        ('提前叫波', '当前波全部僵尸出场后即可叫下一波，不必等待清完；未清完的僵尸留在场上，新一波叠加出场。最后一只僵尸出场后15秒内每提前1秒奖励2金币，立即叫波最多30金币；倒计时结束仍未叫波，下一波自动开始且不给奖励。只有第一波前有15秒准备，之后没有单独准备阶段（清场后也继续走当前波奖励窗）。每波清空各自发清波奖励；所有已叫波都清空时才清场并恢复守卫/阿豆。HUD进度按所有未清空波次合计。')
        ,
        ('v1.4 场景塔', '位置：卷心菜投手塔在西路口左侧(312,362)，菜问塔在东路口右侧(1000,345)；两塔均为场景塔，不可建造/铲除。菜问塔：固定墨绿色圆座，自带3名菜问士兵；单人 HP 50/80/120、伤害 4/6/9、间隔 0.6/0.5/0.5秒、护甲 0/2/2，三阶起每次普攻40%概率额外普攻一次；复活统一8秒；升级160→260金。卷心菜投手塔：固定紫色圆座；射程200/225/250、伤害40/65/90、攻击间隔2秒、溅射60/70/80（次目标65%）；三阶20%概率扔出1.5倍大小卷心菜，100伤害并使范围内被溅射到的僵尸眩晕0.5秒（溅射半径×1.5）；升级200→300金。'),
        ('v1.4 阿豆与守护', '阿豆生命150、攻击26/0.7秒、25%概率三连发（3颗各26伤害）；所有坚果/菜问士兵复活统一8秒。金穗农庄有2座蓝色农舍（西坡/南坡）和2个粉色的出怪口，四条路线在东路口(900,345)与西路口(430,362)之间形成两条弧线，两条路都有敌人通过；任意一个农舍被漏过都会扣生命。'),
        ('v1.4 升级界面', '双分支（1→2）弹窗宽332px；单分支的2→3弹窗宽244px；已达最高形态弹窗宽228px。点击任一升级选项成功后自动关闭；铲除按钮为红色并带铲子图标，仅保留铲除及返还数额，不再显示底部小字。场景塔弹窗不提供铲除按钮。'),
        ('v1.4 平衡修订', '卷心菜投手塔攻击间隔改为2秒，三阶巨型卷心菜范围眩晕改为0.5秒；舞王改为6000HP/6护甲，每走6秒停1秒固定召唤3只橄榄球僵尸+3只史莱姆僵尸；小史莱姆死亡自爆，在52px内对守卫与阿豆造成20点真实伤害（无视护甲，不伤害塔体）。基础僵尸HP：普通80、路障150、疾跑100、铁桶300、气球100、橄榄球500、小鬼60。樱桃轰炸改为200伤害（对首领×1.25）。')
    ]
    r = 4
    for a, b in notes:
        ws.cell(row=r, column=1, value=a); ws.cell(row=r, column=2, value=b)
        r += 1
    style_rows(ws, 4, r - 1, 2, wrap_cols=(1, 2))
    for rr in range(4, r):
        ws.row_dimensions[rr].height = 46
    widths(ws, [16, 120])

    out = ROOT / 'docs' / '数值表.xlsx'
    wb.save(out)
    return out


if __name__ == '__main__':
    md = build_markdown()
    (ROOT / 'docs' / '数值表.md').write_text(md, encoding='utf-8')
    print('wrote docs/数值表.md', len(md), 'chars')
    xlsx = build_xlsx()
    print('wrote', xlsx)
