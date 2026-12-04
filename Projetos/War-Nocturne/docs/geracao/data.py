# Dados do WAR: Nocturne Forge World (estrutura do War tradicional)
REGIONS = [
    # id, nome, equivalente, bonus, cor, fonte
    ("pyre-desert", "Pyre Desert", "Ásia", 7, "#D9A62A", "confirmado"),
    ("arridian-plain", "Arridian Plain", "América do Norte", 5, "#3566B8", "confirmado"),
    ("mount-deathfire", "Mount Deathfire", "Europa", 5, "#C4372A", "confirmado"),
    ("tharken-delta", "T'harken Delta", "África", 3, "#DD7420", "confirmado"),
    ("serpents-fang", "Serpent's Fang", "América do Sul", 2, "#2F8A45", "confirmado"),
    ("prometheus", "Prometheus", "Oceania", 2, "#8C939B", "confirmado"),
]

# id, nome (prefixo, principal), regiao, equivalente War, semente (x, y), ilha?, fonte
# fonte: C = confirmado na 2d4chan; D = descritivo (lugar real + descrição em português)
T = [
    ("arridian-extremo-oeste", ("Arridian Plain", "Extremo Oeste"), "arridian-plain", "Alasca", (135, 255), False, "D"),
    ("themian-ash-ridges", (None, "Themian Ash Ridges"), "arridian-plain", "Mackenzie", (290, 215), False, "C"),
    ("arridian-planalto-nordeste", ("Arridian Plain", "Planalto Nordeste"), "arridian-plain", "Groenlândia", (548, 168), True, "D"),
    ("arridian-campos-de-caca", ("Arridian Plain", "Campos de Caça"), "arridian-plain", "Vancouver", (200, 365), False, "D"),
    ("themis", (None, "Themis"), "arridian-plain", "Ottawa", (335, 345), False, "C"),
    ("arridian-margem-leste", ("Arridian Plain", "Margem Leste"), "arridian-plain", "Labrador", (485, 320), False, "D"),
    ("arridian-vale-sudoeste", ("Arridian Plain", "Vale Sudoeste"), "arridian-plain", "Califórnia", (235, 470), False, "D"),
    ("epimethus", (None, "Epimethus"), "arridian-plain", "Nova York", (395, 455), False, "C"),
    ("arridian-passagem-sul", ("Arridian Plain", "Passagem Sul"), "arridian-plain", "México", (330, 560), False, "D"),

    ("fang-picos-do-norte", ("Serpent's Fang", "Picos do Norte"), "serpents-fang", "Venezuela", (480, 705), False, "D"),
    ("fang-vertente-leste", ("Serpent's Fang", "Vertente Leste"), "serpents-fang", "Brasil", (575, 805), False, "D"),
    ("fang-vertente-oeste", ("Serpent's Fang", "Vertente Oeste"), "serpents-fang", "Peru", (430, 825), False, "D"),
    ("fang-picos-do-sul", ("Serpent's Fang", "Picos do Sul"), "serpents-fang", "Argentina", (500, 940), False, "D"),

    ("deathfire-ilhota-vulcanica", ("Mount Deathfire", "Ilhota Vulcânica"), "mount-deathfire", "Islândia", (672, 196), True, "D"),
    ("deathfire-encosta-oeste", ("Mount Deathfire", "Encosta Oeste"), "mount-deathfire", "Inglaterra", (800, 300), False, "D"),
    ("dragonspire-ridge", (None, "Dragonspire Ridge"), "mount-deathfire", "Suécia", (930, 225), False, "C"),
    ("deathfire-encosta-leste", ("Mount Deathfire", "Encosta Leste"), "mount-deathfire", "Moscou", (1030, 330), False, "D"),
    ("ignea", (None, "Ignea"), "mount-deathfire", "Alemanha", (880, 365), False, "C"),
    ("deathfire-encosta-sul", ("Mount Deathfire", "Encosta Sul"), "mount-deathfire", "Polônia", (975, 430), False, "D"),
    ("deathfire-sope-sudoeste", ("Mount Deathfire", "Sopé Sudoeste"), "mount-deathfire", "Portugal", (815, 455), False, "D"),

    ("tharken-margem-oeste", ("T'harken Delta", "Margem Oeste"), "tharken-delta", "Argélia", (790, 650), False, "D"),
    ("clymene", (None, "Clymene"), "tharken-delta", "Egito", (945, 615), False, "C"),
    ("tharken-foz", ("T'harken Delta", "Foz"), "tharken-delta", "Sudão", (985, 750), False, "D"),
    ("skarokk", (None, "Skarokk"), "tharken-delta", "Congo", (850, 790), False, "C"),
    ("tharken-margem-sul", ("T'harken Delta", "Margem Sul"), "tharken-delta", "África do Sul", (905, 915), False, "D"),
    ("geysarr-fumarolas", ("Gey'sarr Ocean", "Fumarolas"), "tharken-delta", "Madagascar", (1075, 905), True, "D"),

    ("pyre-dunas-noroeste", ("Pyre Desert", "Dunas do Noroeste"), "pyre-desert", "Omsk", (1255, 265), False, "D"),
    ("acerbian-costa-oeste", ("Acerbian Sea", "Costa Oeste"), "pyre-desert", "Dudinka", (1425, 215), False, "D"),
    ("acerbian-costa-leste", ("Acerbian Sea", "Costa Leste"), "pyre-desert", "Sibéria", (1605, 205), False, "D"),
    ("pyre-escarpa-leste", ("Pyre Desert", "Escarpa Leste"), "pyre-desert", "Vladivostok", (1765, 300), False, "D"),
    ("scorian-plane", (None, "Scorian Plane"), "pyre-desert", "Aral", (1235, 405), False, "C"),
    ("cindara-plateau", (None, "Cindara Plateau"), "pyre-desert", "Mongólia", (1425, 345), False, "C"),
    ("pyre-planalto-norte", ("Pyre Desert", "Planalto Norte"), "pyre-desert", "Tchita", (1595, 335), False, "D"),
    ("pyre-trilha-burning-walk", ("Pyre Desert", "Trilha do Burning Walk"), "pyre-desert", "China", (1505, 475), False, "D"),
    ("geysarr-arquipelago-norte", ("Gey'sarr Ocean", "Arquipélago Norte"), "pyre-desert", "Japão", (1770, 560), True, "D"),
    ("pyre-fronteira-oeste", ("Pyre Desert", "Fronteira Oeste"), "pyre-desert", "Oriente Médio", (1210, 565), False, "D"),
    ("pyre-ermo-do-sul", ("Pyre Desert", "Ermo do Sul"), "pyre-desert", "Índia", (1365, 610), False, "D"),
    ("pyre-dunas-sudeste", ("Pyre Desert", "Dunas do Sudeste"), "pyre-desert", "Vietnã", (1560, 640), False, "D"),

    ("teleportarium", (None, "Teleportarium"), "prometheus", "Sumatra", (1640, 925), False, "C"),
    ("hall-of-relics", (None, "Hall of Relics"), "prometheus", "Bornéu", (1730, 830), False, "C"),
    ("chalice-of-fire", (None, "Chalice of Fire"), "prometheus", "Nova Guiné", (1815, 900), False, "C"),
    ("eye-of-vulkan", (None, "Eye of Vulkan"), "prometheus", "Austrália", (1720, 960), False, "C"),
]

W = {
 "Alasca": ["Mackenzie", "Vancouver", "Vladivostok"],
 "Mackenzie": ["Alasca", "Vancouver", "Ottawa", "Groenlândia"],
 "Groenlândia": ["Mackenzie", "Labrador", "Islândia"],
 "Vancouver": ["Alasca", "Mackenzie", "Ottawa", "Califórnia"],
 "Ottawa": ["Mackenzie", "Vancouver", "Labrador", "Califórnia", "Nova York"],
 "Labrador": ["Groenlândia", "Ottawa", "Nova York"],
 "Califórnia": ["Vancouver", "Ottawa", "Nova York", "México"],
 "Nova York": ["Ottawa", "Labrador", "Califórnia", "México"],
 "México": ["Califórnia", "Nova York", "Venezuela"],
 "Venezuela": ["México", "Brasil", "Peru"],
 "Brasil": ["Venezuela", "Peru", "Argentina", "Argélia"],
 "Peru": ["Venezuela", "Brasil", "Argentina"],
 "Argentina": ["Peru", "Brasil"],
 "Islândia": ["Groenlândia", "Inglaterra"],
 "Inglaterra": ["Islândia", "Suécia", "Alemanha", "Portugal"],
 "Suécia": ["Inglaterra", "Moscou"],
 "Moscou": ["Suécia", "Polônia", "Omsk", "Aral", "Oriente Médio"],
 "Alemanha": ["Inglaterra", "Portugal", "Polônia"],
 "Polônia": ["Alemanha", "Moscou", "Portugal", "Oriente Médio", "Egito"],
 "Portugal": ["Inglaterra", "Alemanha", "Polônia", "Argélia", "Egito"],
 "Argélia": ["Portugal", "Brasil", "Egito", "Sudão", "Congo"],
 "Egito": ["Argélia", "Portugal", "Polônia", "Sudão", "Oriente Médio"],
 "Sudão": ["Egito", "Argélia", "Congo", "África do Sul", "Madagascar"],
 "Congo": ["Argélia", "Sudão", "África do Sul"],
 "África do Sul": ["Congo", "Sudão", "Madagascar"],
 "Madagascar": ["África do Sul", "Sudão"],
 "Oriente Médio": ["Egito", "Polônia", "Moscou", "Aral", "Índia"],
 "Aral": ["Moscou", "Omsk", "China", "Índia", "Oriente Médio"],
 "Omsk": ["Moscou", "Aral", "Dudinka", "Mongólia", "China"],
 "Dudinka": ["Omsk", "Sibéria", "Tchita", "Mongólia"],
 "Sibéria": ["Dudinka", "Tchita", "Vladivostok"],
 "Tchita": ["Dudinka", "Sibéria", "Vladivostok", "Mongólia", "China"],
 "Mongólia": ["Omsk", "Dudinka", "Tchita", "China"],
 "Vladivostok": ["Sibéria", "Tchita", "China", "Japão", "Alasca"],
 "China": ["Aral", "Omsk", "Mongólia", "Tchita", "Vladivostok", "Japão", "Índia", "Vietnã"],
 "Japão": ["China", "Vladivostok"],
 "Índia": ["Oriente Médio", "Aral", "China", "Vietnã", "Sumatra"],
 "Vietnã": ["Índia", "China", "Bornéu"],
 "Sumatra": ["Índia", "Austrália"],
 "Bornéu": ["Vietnã", "Nova Guiné", "Austrália"],
 "Nova Guiné": ["Bornéu", "Austrália"],
 "Austrália": ["Sumatra", "Bornéu", "Nova Guiné"],
}

# massas de terra (polígono base, antes da distorção)
LAND = {
 "arridian-plain": [(70,175),(200,150),(400,145),(450,215),(560,250),(565,390),(490,500),(410,590),(345,622),(265,575),(175,525),(105,425),(72,300)],
 "serpents-fang": [(405,660),(520,645),(615,700),(640,800),(595,880),(545,985),(475,1000),(440,925),(385,845),(372,745)],
 "mount-deathfire": [(752,245),(860,180),(1000,170),(1080,235),(1092,380),(1045,478),(945,505),(800,505),(745,430),(740,320)],
 "tharken-delta": [(722,605),(820,565),(1000,568),(1060,640),(1048,790),(985,875),(935,990),(862,992),(822,900),(772,800),(722,705)],
 "pyre-desert": [(1142,205),(1300,162),(1500,152),(1700,150),(1832,200),(1845,330),(1735,420),(1660,520),(1640,640),(1565,720),(1420,722),(1290,690),(1152,640),(1122,500),(1132,320)],
 "prometheus": [(1600,785),(1760,762),(1860,815),(1862,960),(1765,1010),(1625,1000),(1585,900)],
}
ISLAND_R = {"arridian-planalto-nordeste": (58, 40), "deathfire-ilhota-vulcanica": (50, 40), "geysarr-fumarolas": (38, 62), "geysarr-arquipelago-norte": (40, 62)}
MOON = ((1735, 895), 128)
