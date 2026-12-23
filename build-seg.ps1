# Gera data-seg.js (window.DASH_SEG) = aba "Funil Seguidores" da dash nova.
# Campanha GIACO | ENG | P1-FRIO | | 24-09-26 | C1 (id 52595668137985) · conta CA 01 - Giacobelli (874011009275887), via MCP do Meta.
# Insumo: data/seg_raw.json = resposta do ads_get_ad_entities (level=ad, filtro campaign.id, time_increment=1,
#   fields amount_spent, impressions, reach, link_click, results[profile_visit_view], instagram_profile_follow_v2).
# Mapeamento no formato padrao da dash: lp = VISITAS AO PERFIL · cd = visitas (conversao = seguidores / visitas)
#   · "leads" = SEGUIDORES (1 registro por seguidor, contagem do Meta por anuncio x dia).
# O cron NAO toca neste arquivo: refresh = re-puxar o MCP, sobrescrever data/seg_raw.json e rodar este build.
$ErrorActionPreference='Stop'
$TAX=1.1385; $root='C:\dev\sala-giaco'
$CAMP='GIACO | ENG | P1-FRIO | | 24-09-26 | C1'
# conjunto de cada anuncio (o diario nao traz adset_name)
$ADSET=@{ '52595724991785'='CTV 02 - Todo l'+[char]0x00ED+'der precisa de contrapontos. Sabe por qu'+[char]0x00EA+'?';
          '52595725040585'='CTV 01 - Um dos meus sonhos'; '52595725769585'='CTV 03 - O que mais escuto' }
$j=Get-Content "$root\data\seg_raw.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$rows=$j.ad_entities | ConvertFrom-Json
$meta=@(); $leads=@()
foreach($r in $rows){
  $vis=0; if($r.results -and $r.results.values){ $vis=[int]$r.results.values[0].value }
  $fol=[int]$r.instagram_profile_follow_v2
  $ad=[string]$r.name; $as=$ADSET[[string]$r.id]; if(-not $as){ $as='(conjunto)' }
  $ad=$ad+" ("+$as.Substring(0,6)+")"   # 2 anuncios tem o MESMO nome (CTV 01 e 02) -> separa pelo conjunto
  $meta += [pscustomobject]@{ d=[string]$r.date_start; camp=$CAMP; adset=$as; ad=$ad; sp=[math]::Round([double]$r.amount_spent.value,2);
    im=[int]$r.impressions; cl=[int]$r.link_click; rc=[int]$r.reach; lp=$vis; cd=$vis }
  for($n=0;$n -lt $fol;$n++){ $leads += [pscustomobject]@{ d=[string]$r.date_start; src='meta'; plat='Instagram'; camp=$CAMP; adset=$as; ad=$ad; trk=1; perfil=''; area='' } }
}
$dates=@($meta | ForEach-Object { $_.d } | Sort-Object -Unique)
$gen=(Get-Date).ToString('dd/MM/yyyy HH:mm')
$b=[pscustomobject]@{ generated_at_brt=$gen; build_id=(Get-Date).ToUniversalTime().ToString('yyyyMMddHHmmss'); today=(Get-Date).ToString('yyyy-MM-dd')
  date_min=$dates[0]; date_max=$dates[-1]; tax_factor=$TAX; client_name='Giaco'; main_product=('Funil Seguidores '+[char]0x00B7+' Meta MCP')
  sample_min_spend=50.0; sample_min_leads=10; top_ads_n=10; meta_cpl=$null; volume_min_amostral=10; n_dias_corte=5; source='mcp' }
Remove-TypeData System.Array -ErrorAction SilentlyContinue
$out=([pscustomobject]@{ build=$b; leads=$leads; meta=$meta }) | ConvertTo-Json -Depth 5 -Compress
[IO.File]::WriteAllText("$root\data-seg.js",("window.DASH_SEG="+$out+";"),(New-Object Text.UTF8Encoding($false)))
$sp=($meta|Measure-Object sp -Sum).Sum; $vi=($meta|Measure-Object lp -Sum).Sum
Write-Host ("SEG: {0}..{1} | linhas={2} | gasto cru R$ {3:N2} | visitas={4} | seguidores={5}" -f $dates[0],$dates[-1],$meta.Count,$sp,$vi,$leads.Count)
