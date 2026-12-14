# Интеграция принятого CMUdict IPA и редакционная приёмка карточек

Дата отчёта: 15.12.2026 (Asia/Singapore). Основание: независимое решение [Review приёмки](https://github.com/dvpot/EnglishWords/blob/7f7b7d1c8dec5d58723b8ee5e49b5e74385630c1/codex/reviews/002-cmudict-acceptance.md).

## Итог

- Интегрированы 150 из 150 принятых транскрипций: 148 прямых словарных строк CMUdict и 2 редакционные композиции фраз.
- Все 150 карточек имеют статус `editorialStatus: reviewed`; у каждой проверены смысл, часть речи, пример, перевод, visual brief и выбранная IPA с контекстом. Карточечный review опирается на полный построчный аудит, 16 ранее принятых текстовых уточнений и повторную сверку с решением CMUdict.
- Все 150 IPA имеют точное свидетельство из принятого набора; ARPAbet, альтернативы, контекстные правила и URL строк перечислены в активном evidence. Уверенность 132 записей высокая, 18 средняя; у фраз и вариантов средняя оценка сохраняет различие источников/контекста.
- Стабильные ID, леммы, части речи и категории сохранены. Все 150 изображения остаются `planned`; графическое утверждение независимо от текстового review.

## Источники и воспроизводимость

Источник: [кандидат CMUdict v1](../../data/content/cmudict-ipa-candidate-v1.json), commit `74790861f652b15e4ac49015a90074ad62a27690`; SHA-256 словаря `81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22`; SHA-256 принятого candidate v1 `3446f3b9e3ab31be00bdddb1ee70aa735cd1c60bc0cad803bc908c55cddf1b4a`. Пересборка независимого кандидата из словаря и преобразователя `scripts/cmudict-ipa.mjs` дала идентичный файл байт-в-байт. Преобразование использует зафиксированную таблицу ARPAbet → IPA, правила ударения, `AH0 → ə`, `AH1/AH2 → ʌ`, `ER0 → ɚ`, `ER1/ER2 → ɝ`, `R → ɹ`, tie bar для аффрикат; слоговые границы не выводятся.

Выбранные формы `read` /ɹid/ и `close` /kloʊz/ согласованы с контекстом карточек; альтернативы остаются в evidence. `in front of` /ɪn ˈfɹʌnt əv/ и `next to` /ˈnɛkst tə/ помечены как композиции из компонентных записей, а не записи CMUdict целых фраз. Это редакционная широкая IPA, не проверка носителем или заключение сертифицированного лингвиста; вариативные формы не объявляются единственным допустимым произношением США.

Полный оригинальный LICENSE CMUdict включён в Mini App по локальной ссылке; проверяются его исходная контрольная сумма и тождество публичной копии. Решение о распространении ограничено этим производным IPA-набором и не меняет лицензию EnglishWords. Юридическая экспертиза не проводилась. Предыдущий Wiktionary/Cambridge набор остаётся только в Git history на `0a14208ce3759c439526f54065d1b128df1ce942`; активный каталог, Mini App и payload на него не ссылаются.

## Полный снимок редакционно принятых карточек

В таблице зафиксированы все активные строки после интеграции. Для каждой сверены значение и часть речи, естественность примера и соответствие перевода, ясность visual brief для начинающего, источниковая IPA и контекст выбора. Полные сведения ARPAbet и варианты доступны в `data/content/pronunciation-evidence-v2.json`.

| ID | Лемма / POS / значение | Пример → перевод | en-US IPA | Источник | Visual brief | Текст / IPA | Изображение |
|---|---|---|---|---|---|---|---|
| ew-0001 | mother / noun / мама | My mother is at home. → Моя мама дома. | /ˈmʌðɚ/ (high) | прямая CMUdict-запись | An adult mother smiling at her child | reviewed / verified | planned |
| ew-0002 | father / noun / папа | My father is here. → Мой папа здесь. | /ˈfɑðɚ/ (high) | прямая CMUdict-запись | A father greeting his child | reviewed / verified | planned |
| ew-0003 | child / noun / ребёнок | The child is playing. → Ребёнок играет. | /t͡ʃaɪld/ (high) | прямая CMUdict-запись | One school-age child with a toy | reviewed / verified | planned |
| ew-0004 | friend / noun / друг, подруга | She is my friend. → Она моя подруга. | /fɹɛnd/ (high) | прямая CMUdict-запись | Two friends waving to each other | reviewed / verified | planned |
| ew-0005 | family / noun / семья | This is my family. → Это моя семья. | /ˈfæməli/ (medium) | прямая CMUdict-запись | A family group of adults and children together | reviewed / verified | planned |
| ew-0006 | man / noun / мужчина | The man is reading. → Мужчина читает. | /mæn/ (high) | прямая CMUdict-запись | One adult man standing neutrally | reviewed / verified | planned |
| ew-0007 | woman / noun / женщина | The woman is walking. → Женщина идёт. | /ˈwʊmən/ (high) | прямая CMUdict-запись | One adult woman standing neutrally | reviewed / verified | planned |
| ew-0008 | teacher / noun / учитель | The teacher is at school. → Учитель в школе. | /ˈtit͡ʃɚ/ (high) | прямая CMUdict-запись | Teacher beside a classroom board with no writing | reviewed / verified | planned |
| ew-0009 | doctor / noun / врач | The doctor is here. → Врач здесь. | /ˈdɑktɚ/ (medium) | прямая CMUdict-запись | Doctor wearing a stethoscope in a simple clinic | reviewed / verified | planned |
| ew-0010 | person / noun / человек | One person is waiting. → Один человек ждёт. | /ˈpɝsən/ (high) | прямая CMUdict-запись | One neutral adult figure standing alone | reviewed / verified | planned |
| ew-0011 | house / noun / дом | This is our house. → Это наш дом. | /haʊs/ (high) | прямая CMUdict-запись | A small detached house | reviewed / verified | planned |
| ew-0012 | room / noun / комната | This room is small. → Эта комната маленькая. | /ɹum/ (high) | прямая CMUdict-запись | Cutaway of one simple furnished room | reviewed / verified | planned |
| ew-0013 | door / noun / дверь | Open the door. → Открой дверь. | /dɔɹ/ (high) | прямая CMUdict-запись | A single closed wooden door | reviewed / verified | planned |
| ew-0014 | window / noun / окно | Close the window. → Закрой окно. | /ˈwɪndoʊ/ (high) | прямая CMUdict-запись | A simple four-pane window | reviewed / verified | planned |
| ew-0015 | table / noun / стол | The book is on the table. → Книга на столе. | /ˈteɪbəl/ (high) | прямая CMUdict-запись | One dining table | reviewed / verified | planned |
| ew-0016 | chair / noun / стул | Sit on the chair. → Сядь на стул. | /t͡ʃɛɹ/ (high) | прямая CMUdict-запись | One wooden chair | reviewed / verified | planned |
| ew-0017 | bed / noun / кровать | The bed is big. → Кровать большая. | /bɛd/ (high) | прямая CMUdict-запись | A single made bed | reviewed / verified | planned |
| ew-0018 | kitchen / noun / кухня | I am in the kitchen. → Я на кухне. | /ˈkɪt͡ʃən/ (high) | прямая CMUdict-запись | Simple kitchen with sink and cabinets | reviewed / verified | planned |
| ew-0019 | bathroom / noun / ванная комната | The bathroom is clean. → Ванная комната чистая. | /ˈbæθˌɹum/ (high) | прямая CMUdict-запись | Bathroom with sink and bathtub | reviewed / verified | planned |
| ew-0020 | lamp / noun / лампа | Turn on the lamp. → Включи лампу. | /læmp/ (high) | прямая CMUdict-запись | One illuminated table lamp | reviewed / verified | planned |
| ew-0021 | water / noun / вода | I drink water. → Я пью воду. | /ˈwɔtɚ/ (high) | прямая CMUdict-запись | Clear glass of water | reviewed / verified | planned |
| ew-0022 | bread / noun / хлеб | I eat bread. → Я ем хлеб. | /bɹɛd/ (high) | прямая CMUdict-запись | Loaf of bread with one slice | reviewed / verified | planned |
| ew-0023 | milk / noun / молоко | The milk is cold. → Молоко холодное. | /mɪlk/ (high) | прямая CMUdict-запись | Glass and plain jug of white milk | reviewed / verified | planned |
| ew-0024 | egg / noun / яйцо | I want an egg. → Я хочу яйцо. | /ɛɡ/ (high) | прямая CMUdict-запись | One whole egg and one boiled half | reviewed / verified | planned |
| ew-0025 | apple / noun / яблоко | This apple is red. → Это яблоко красное. | /ˈæpəl/ (high) | прямая CMUdict-запись | One red apple with leaf | reviewed / verified | planned |
| ew-0026 | banana / noun / банан | I eat a banana. → Я ем банан. | /bəˈnænə/ (high) | прямая CMUdict-запись | One yellow banana | reviewed / verified | planned |
| ew-0027 | rice / noun / рис | We eat rice. → Мы едим рис. | /ɹaɪs/ (high) | прямая CMUdict-запись | Bowl of cooked white rice | reviewed / verified | planned |
| ew-0028 | meat / noun / мясо | We buy meat. → Мы покупаем мясо. | /mit/ (high) | прямая CMUdict-запись | Simple cooked meat portion on a plate, non-graphic | reviewed / verified | planned |
| ew-0029 | fish / noun / рыба | I eat fish. → Я ем рыбу. | /fɪʃ/ (high) | прямая CMUdict-запись | Cooked fish fillet on plate, clearly food | reviewed / verified | planned |
| ew-0030 | soup / noun / суп | The soup is hot. → Суп горячий. | /sup/ (high) | прямая CMUdict-запись | Bowl of vegetable soup with steam | reviewed / verified | planned |
| ew-0031 | phone / noun / телефон | This is my phone. → Это мой телефон. | /foʊn/ (high) | прямая CMUdict-запись | One smartphone with blank screen | reviewed / verified | planned |
| ew-0032 | key / noun / ключ | I have a key. → У меня есть ключ. | /ki/ (high) | прямая CMUdict-запись | One ordinary house key | reviewed / verified | planned |
| ew-0033 | book / noun / книга | I read a book. → Я читаю книгу. | /bʊk/ (high) | прямая CMUdict-запись | One closed book with blank cover | reviewed / verified | planned |
| ew-0034 | bag / noun / сумка | My bag is on the chair. → Моя сумка на стуле. | /bæɡ/ (high) | прямая CMUdict-запись | One everyday shoulder bag | reviewed / verified | planned |
| ew-0035 | pen / noun / ручка | I write with a pen. → Я пишу ручкой. | /pɛn/ (high) | прямая CMUdict-запись | One ballpoint pen | reviewed / verified | planned |
| ew-0036 | cup / noun / чашка | This cup is empty. → Эта чашка пустая. | /kʌp/ (high) | прямая CMUdict-запись | One ceramic cup with handle | reviewed / verified | planned |
| ew-0037 | shoe / noun / туфля | This shoe is new. → Эта туфля новая. | /ʃu/ (high) | прямая CMUdict-запись | One simple everyday shoe | reviewed / verified | planned |
| ew-0038 | shirt / noun / рубашка | His shirt is blue. → Его рубашка синяя. | /ʃɝt/ (high) | прямая CMUdict-запись | One button-up shirt | reviewed / verified | planned |
| ew-0039 | money / noun / деньги | I need money. → Мне нужны деньги. | /ˈmʌni/ (high) | прямая CMUdict-запись | Generic coins and banknotes without markings | reviewed / verified | planned |
| ew-0040 | clock / noun / часы | Look at the clock. → Посмотри на часы. | /klɑk/ (high) | прямая CMUdict-запись | Analog wall clock with tick marks and hands, no numerals | reviewed / verified | planned |
| ew-0041 | head / noun / голова | Touch your head. → Дотронься до головы. | /hɛd/ (high) | прямая CMUdict-запись | Neutral fully clothed character pointing to head | reviewed / verified | planned |
| ew-0042 | eye / noun / глаз | Close one eye. → Закрой один глаз. | /aɪ/ (high) | прямая CMUdict-запись | Neutral face with one eye gently highlighted | reviewed / verified | planned |
| ew-0043 | ear / noun / ухо | This is my ear. → Это моё ухо. | /iɹ/ (medium) | прямая CMUdict-запись | Side view of neutral head with ear highlighted | reviewed / verified | planned |
| ew-0044 | nose / noun / нос | Touch your nose. → Дотронься до носа. | /noʊz/ (high) | прямая CMUdict-запись | Neutral face with nose highlighted | reviewed / verified | planned |
| ew-0045 | mouth / noun / рот | Open your mouth. → Открой рот. | /maʊθ/ (high) | прямая CMUdict-запись | Neutral face with mouth highlighted | reviewed / verified | planned |
| ew-0046 | hand / noun / кисть руки | Put your hand on the table. → Положи кисть руки на стол. | /hænd/ (high) | прямая CMUdict-запись | One open hand with wrist visible | reviewed / verified | planned |
| ew-0047 | arm / noun / рука (от плеча до кисти) | Stretch your arm out. → Вытяни руку. | /ɑɹm/ (high) | прямая CMUdict-запись | Fully clothed character with entire arm highlighted | reviewed / verified | planned |
| ew-0048 | leg / noun / нога | Move your leg. → Подвигай ногой. | /lɛɡ/ (high) | прямая CMUdict-запись | Fully clothed character with one leg highlighted | reviewed / verified | planned |
| ew-0049 | foot / noun / ступня | Move your foot. → Подвигай ступнёй. | /fʊt/ (high) | прямая CMUdict-запись | Neutral foot in a plain sock, ankle visible | reviewed / verified | planned |
| ew-0050 | hair / noun / волосы | Her hair is short. → У неё короткие волосы. | /hɛɹ/ (high) | прямая CMUdict-запись | Neutral head with hair highlighted | reviewed / verified | planned |
| ew-0051 | school / noun / школа | I go to school. → Я хожу в школу. | /skul/ (high) | прямая CMUdict-запись | Recognizable school building without signage | reviewed / verified | planned |
| ew-0052 | shop / noun / магазин | We go to the shop. → Мы идём в магазин. | /ʃɑp/ (high) | прямая CMUdict-запись | Small shop with display window and unlettered awning | reviewed / verified | planned |
| ew-0053 | hospital / noun / больница | The doctor works at the hospital. → Врач работает в больнице. | /ˈhɑsˌpɪtəl/ (high) | прямая CMUdict-запись | Hospital building with neutral medical cross symbol | reviewed / verified | planned |
| ew-0054 | park / noun / парк | We walk in the park. → Мы гуляем в парке. | /pɑɹk/ (high) | прямая CMUdict-запись | Park with path, grass, tree and bench | reviewed / verified | planned |
| ew-0055 | street / noun / улица | The street is quiet. → На этой улице тихо. | /stɹit/ (high) | прямая CMUdict-запись | Simple city street with pavement and buildings | reviewed / verified | planned |
| ew-0056 | car / noun / машина | The car is red. → Машина красная. | /kɑɹ/ (high) | прямая CMUdict-запись | One ordinary car | reviewed / verified | planned |
| ew-0057 | bus / noun / автобус | I take the bus. → Я езжу на автобусе. | /bʌs/ (high) | прямая CMUdict-запись | One city bus with no route text | reviewed / verified | planned |
| ew-0058 | train / noun / поезд | We go by train. → Мы едем на поезде. | /tɹeɪn/ (high) | прямая CMUdict-запись | One passenger train | reviewed / verified | planned |
| ew-0059 | bike / noun / велосипед | My bike is new. → Мой велосипед новый. | /baɪk/ (high) | прямая CMUdict-запись | One bicycle | reviewed / verified | planned |
| ew-0060 | city / noun / город | This city is big. → Этот город большой. | /ˈsɪti/ (high) | прямая CMUdict-запись | Simple skyline with several buildings | reviewed / verified | planned |
| ew-0061 | sun / noun / солнце | The sun is bright. → Солнце яркое. | /sʌn/ (high) | прямая CMUdict-запись | Yellow sun in a pale sky | reviewed / verified | planned |
| ew-0062 | moon / noun / луна | Look at the moon. → Посмотри на луну. | /mun/ (high) | прямая CMUdict-запись | One crescent moon on neutral pale sky | reviewed / verified | planned |
| ew-0063 | tree / noun / дерево | The tree is tall. → Дерево высокое. | /tɹi/ (high) | прямая CMUdict-запись | One leafy tree | reviewed / verified | planned |
| ew-0064 | flower / noun / цветок | This flower is red. → Этот цветок красный. | /ˈflaʊɚ/ (high) | прямая CMUdict-запись | One flower with stem and leaves | reviewed / verified | planned |
| ew-0065 | rain / noun / дождь | I can hear the rain. → Я слышу дождь. | /ɹeɪn/ (high) | прямая CMUdict-запись | Cloud with falling raindrops | reviewed / verified | planned |
| ew-0066 | snow / noun / снег | The snow is white. → Снег белый. | /snoʊ/ (high) | прямая CMUdict-запись | Falling snowflakes over a small snowy patch | reviewed / verified | planned |
| ew-0067 | dog / noun / собака | The dog is standing. → Собака стоит. | /dɔɡ/ (high) | прямая CMUdict-запись | One friendly dog standing | reviewed / verified | planned |
| ew-0068 | cat / noun / кошка | The cat is sleeping. → Кошка спит. | /kæt/ (high) | прямая CMUdict-запись | One cat sitting | reviewed / verified | planned |
| ew-0069 | bird / noun / птица | The bird is in the tree. → Птица на дереве. | /bɝd/ (high) | прямая CMUdict-запись | One small bird perched on a twig | reviewed / verified | planned |
| ew-0070 | horse / noun / лошадь | The horse is big. → Лошадь большая. | /hɔɹs/ (high) | прямая CMUdict-запись | One horse standing | reviewed / verified | planned |
| ew-0071 | go / verb / идти, направляться | I go to school. → Я иду в школу. | /ɡoʊ/ (high) | прямая CMUdict-запись | Person walking away from a house toward a school, directional cue | reviewed / verified | planned |
| ew-0072 | come / verb / приходить | Come here, please. → Подойди сюда, пожалуйста. | /kʌm/ (high) | прямая CMUdict-запись | Person approaching a waiting person, directional cue | reviewed / verified | planned |
| ew-0073 | get / verb / получать | I get a letter. → Я получаю письмо. | /ɡɛt/ (medium) | прямая CMUdict-запись | Recipient taking a letter from a delivery person | reviewed / verified | planned |
| ew-0074 | give / verb / давать | Give me the book. → Дай мне книгу. | /ɡɪv/ (high) | прямая CMUdict-запись | Giver extending a book toward another person | reviewed / verified | planned |
| ew-0075 | take / verb / брать | Take the cup. → Возьми чашку. | /teɪk/ (high) | прямая CMUdict-запись | Hand picking up a cup from a table | reviewed / verified | planned |
| ew-0076 | make / verb / готовить (еду) | I make a sandwich. → Я готовлю бутерброд. | /meɪk/ (high) | прямая CMUdict-запись | Person assembling a sandwich | reviewed / verified | planned |
| ew-0077 | do / verb / делать | I do my homework. → Я делаю домашнее задание. | /du/ (high) | прямая CMUdict-запись | Person completing homework at a desk, paper without legible text | reviewed / verified | planned |
| ew-0078 | see / verb / видеть | I see a bird. → Я вижу птицу. | /si/ (high) | прямая CMUdict-запись | Person noticing a bird within line of sight | reviewed / verified | planned |
| ew-0079 | look / verb / смотреть | Look at the tree. → Посмотри на дерево. | /lʊk/ (high) | прямая CMUdict-запись | Person intentionally looking toward a tree | reviewed / verified | planned |
| ew-0080 | hear / verb / слышать | I hear a bird. → Я слышу птицу. | /hiɹ/ (high) | прямая CMUdict-запись | Person noticing a bird sound, simple sound arcs | reviewed / verified | planned |
| ew-0081 | listen / verb / слушать | Listen to the music. → Послушай музыку. | /ˈlɪsən/ (high) | прямая CMUdict-запись | Person attentively listening to headphones | reviewed / verified | planned |
| ew-0082 | say / verb / говорить, произносить | Say hello. → Скажи «привет». | /seɪ/ (high) | прямая CMUdict-запись | Person briefly greeting another person with a raised hand and a small empty speech bubble | reviewed / verified | planned |
| ew-0083 | speak / verb / говорить, разговаривать | I speak English. → Я говорю по-английски. | /spik/ (high) | прямая CMUdict-запись | Two people in conversation, facing one another with natural speaking and listening gestures; no text or speech bubbles | reviewed / verified | planned |
| ew-0084 | read / verb / читать | I read a book. → Я читаю книгу. | /ɹid/ (medium) | прямая CMUdict-запись | Person reading an open book | reviewed / verified | planned |
| ew-0085 | write / verb / писать | Write on the paper. → Пиши на бумаге. | /ɹaɪt/ (high) | прямая CMUdict-запись | Hand writing on blank paper with non-letter strokes | reviewed / verified | planned |
| ew-0086 | eat / verb / есть | I eat an apple. → Я ем яблоко. | /it/ (high) | прямая CMUdict-запись | Person eating an apple | reviewed / verified | planned |
| ew-0087 | drink / verb / пить | I drink water. → Я пью воду. | /dɹɪŋk/ (high) | прямая CMUdict-запись | Person drinking from a glass | reviewed / verified | planned |
| ew-0088 | sleep / verb / спать | I sleep at night. → Я сплю ночью. | /slip/ (high) | прямая CMUdict-запись | Person asleep in bed under a blanket, with a small moon visible through a window | reviewed / verified | planned |
| ew-0089 | walk / verb / ходить пешком | We walk to school. → Мы идём в школу пешком. | /wɔk/ (medium) | прямая CMUdict-запись | Person walking at an ordinary pace | reviewed / verified | planned |
| ew-0090 | run / verb / бежать | I run in the park. → Я бегаю в парке. | /ɹʌn/ (high) | прямая CMUdict-запись | Person running in a park | reviewed / verified | planned |
| ew-0091 | sit / verb / сидеть | Sit here. → Сядь здесь. | /sɪt/ (high) | прямая CMUdict-запись | Person seated on a chair | reviewed / verified | planned |
| ew-0092 | stand / verb / стоять | Stand here. → Встань здесь. | /stænd/ (high) | прямая CMUdict-запись | Person standing upright next to a chair | reviewed / verified | planned |
| ew-0093 | open / verb / открывать | Open the box. → Открой коробку. | /ˈoʊpən/ (high) | прямая CMUdict-запись | Hands lifting lid of a box | reviewed / verified | planned |
| ew-0094 | close / verb / закрывать | Close the box. → Закрой коробку. | /kloʊz/ (medium) | прямая CMUdict-запись | Hands lowering lid of a box | reviewed / verified | planned |
| ew-0095 | buy / verb / покупать | I buy bread. → Я покупаю хлеб. | /baɪ/ (high) | прямая CMUdict-запись | Customer exchanging money for bread at counter | reviewed / verified | planned |
| ew-0096 | help / verb / помогать | Help me, please. → Помоги мне, пожалуйста. | /hɛlp/ (high) | прямая CMUdict-запись | Person assisting another in carrying a small box | reviewed / verified | planned |
| ew-0097 | work / verb / работать | I work at a desk. → Я работаю за столом. | /wɝk/ (high) | прямая CMUdict-запись | Adult working at a desk with laptop | reviewed / verified | planned |
| ew-0098 | play / verb / играть | We play with a ball. → Мы играем с мячом. | /pleɪ/ (high) | прямая CMUdict-запись | Two people playing with a ball | reviewed / verified | planned |
| ew-0099 | wash / verb / мыть | Wash your hands. → Вымой руки. | /wɑʃ/ (high) | прямая CMUdict-запись | Hands under running tap with soap bubbles | reviewed / verified | planned |
| ew-0100 | want / verb / хотеть | I want a banana. → Я хочу банан. | /wɑnt/ (medium) | прямая CMUdict-запись | Person looking at a banana depicted in a small thought bubble | reviewed / verified | planned |
| ew-0101 | big / adjective / большой | The ball is big. → Мяч большой. | /bɪɡ/ (high) | прямая CMUdict-запись | Two same-shape balls, large target foreground and smaller reference | reviewed / verified | planned |
| ew-0102 | small / adjective / маленький | The ball is small. → Мяч маленький. | /smɔl/ (high) | прямая CMUdict-запись | Same balls, small target foreground and larger reference | reviewed / verified | planned |
| ew-0103 | long / adjective / длинный | This pencil is long. → Этот карандаш длинный. | /lɔŋ/ (high) | прямая CMUdict-запись | Long pencil and shorter reference, same orientation | reviewed / verified | planned |
| ew-0104 | short / adjective / короткий | This pencil is short. → Этот карандаш короткий. | /ʃɔɹt/ (high) | прямая CMUdict-запись | Short pencil and longer reference, same orientation | reviewed / verified | planned |
| ew-0105 | new / adjective / новый | The book is new. → Книга новая. | /nu/ (medium) | прямая CMUdict-запись | Pristine unused book contrasted with lightly worn reference | reviewed / verified | planned |
| ew-0106 | old / adjective / старый | The book is old. → Книга старая. | /oʊld/ (high) | прямая CMUdict-запись | Worn book contrasted with pristine reference | reviewed / verified | planned |
| ew-0107 | good / adjective / хороший | This is a good apple. → Это хорошее яблоко. | /ɡʊd/ (medium) | прямая CMUdict-запись | Fresh sound apple contrasted with bruised reference | reviewed / verified | planned |
| ew-0108 | bad / adjective / плохой | This apple is bad. → Это яблоко испорчено. | /bæd/ (high) | прямая CMUdict-запись | Bruised spoiled apple contrasted with fresh reference | reviewed / verified | planned |
| ew-0109 | hot / adjective / горячий | The tea is hot. → Чай горячий. | /hɑt/ (high) | прямая CMUdict-запись | Cup with prominent steam | reviewed / verified | planned |
| ew-0110 | cold / adjective / холодный | The water is cold. → Вода холодная. | /koʊld/ (high) | прямая CMUdict-запись | Glass with ice cubes and condensation | reviewed / verified | planned |
| ew-0111 | happy / adjective / радостный | She is happy. → Она рада. | /ˈhæpi/ (high) | прямая CMUdict-запись | Neutral character with joyful expression | reviewed / verified | planned |
| ew-0112 | sad / adjective / грустный | I am sad. → Мне грустно. | /sæd/ (high) | прямая CMUdict-запись | Neutral character with mild sad expression | reviewed / verified | planned |
| ew-0113 | clean / adjective / чистый | The plate is clean. → Тарелка чистая. | /klin/ (high) | прямая CMUdict-запись | Spotless plate contrasted with a plate bearing crumbs | reviewed / verified | planned |
| ew-0114 | dirty / adjective / грязный | The plate is dirty. → Тарелка грязная. | /ˈdɝti/ (high) | прямая CMUdict-запись | Plate with food crumbs contrasted with clean reference | reviewed / verified | planned |
| ew-0115 | easy / adjective / лёгкий, простой | This task is easy. → Это задание простое. | /ˈizi/ (high) | прямая CMUdict-запись | Simple shape puzzle with one obvious matching piece | reviewed / verified | planned |
| ew-0116 | difficult / adjective / трудный, сложный | This task is difficult. → Это задание сложное. | /ˈdɪfəkəlt/ (high) | прямая CMUdict-запись | More complex shape puzzle with several pieces | reviewed / verified | planned |
| ew-0117 | fast / adjective / быстрый | The train is fast. → Поезд быстрый. | /fæst/ (high) | прямая CMUdict-запись | Train with restrained motion lines | reviewed / verified | planned |
| ew-0118 | slow / adjective / медленный | The turtle is slow. → Черепаха медленная. | /sloʊ/ (high) | прямая CMUdict-запись | Turtle walking slowly with short movement cue | reviewed / verified | planned |
| ew-0119 | full / adjective / полный | The glass is full. → Стакан полный. | /fʊl/ (high) | прямая CMUdict-запись | Glass filled to near rim with water | reviewed / verified | planned |
| ew-0120 | empty / adjective / пустой | The glass is empty. → Стакан пустой. | /ˈɛmpti/ (medium) | прямая CMUdict-запись | Identical glass without liquid | reviewed / verified | planned |
| ew-0121 | red / adjective / красный | The ball is red. → Мяч красный. | /ɹɛd/ (high) | прямая CMUdict-запись | Plain red sphere, neutral background | reviewed / verified | planned |
| ew-0122 | blue / adjective / синий | The ball is blue. → Мяч синий. | /blu/ (high) | прямая CMUdict-запись | Plain blue sphere, neutral background | reviewed / verified | planned |
| ew-0123 | green / adjective / зелёный | The ball is green. → Мяч зелёный. | /ɡɹin/ (high) | прямая CMUdict-запись | Plain green sphere, neutral background | reviewed / verified | planned |
| ew-0124 | yellow / adjective / жёлтый | The ball is yellow. → Мяч жёлтый. | /ˈjɛloʊ/ (high) | прямая CMUdict-запись | Plain yellow sphere, neutral background | reviewed / verified | planned |
| ew-0125 | black / adjective / чёрный | The ball is black. → Мяч чёрный. | /blæk/ (high) | прямая CMUdict-запись | Plain black sphere, neutral background | reviewed / verified | planned |
| ew-0126 | white / adjective / белый | The ball is white. → Мяч белый. | /waɪt/ (medium) | прямая CMUdict-запись | Plain white sphere with clearly visible outline, neutral background | reviewed / verified | planned |
| ew-0127 | brown / adjective / коричневый | The ball is brown. → Мяч коричневый. | /bɹaʊn/ (high) | прямая CMUdict-запись | Plain brown sphere, neutral background | reviewed / verified | planned |
| ew-0128 | pink / adjective / розовый | The ball is pink. → Мяч розовый. | /pɪŋk/ (high) | прямая CMUdict-запись | Plain pink sphere, neutral background | reviewed / verified | planned |
| ew-0129 | orange / adjective / оранжевый | The ball is orange. → Мяч оранжевый. | /ˈɔɹənd͡ʒ/ (medium) | прямая CMUdict-запись | Plain orange sphere, neutral background | reviewed / verified | planned |
| ew-0130 | purple / adjective / фиолетовый | The ball is purple. → Мяч фиолетовый. | /ˈpɝpəl/ (high) | прямая CMUdict-запись | Plain purple sphere, neutral background | reviewed / verified | planned |
| ew-0131 | one / numeral / один | I have one apple. → У меня одно яблоко. | /wʌn/ (high) | прямая CMUdict-запись | Exactly one identical red apple | reviewed / verified | planned |
| ew-0132 | two / numeral / два | I have two apples. → У меня два яблока. | /tu/ (high) | прямая CMUdict-запись | Exactly two identical red apples | reviewed / verified | planned |
| ew-0133 | three / numeral / три | I have three apples. → У меня три яблока. | /θɹi/ (high) | прямая CMUdict-запись | Exactly three identical red apples | reviewed / verified | planned |
| ew-0134 | four / numeral / четыре | I have four apples. → У меня четыре яблока. | /fɔɹ/ (high) | прямая CMUdict-запись | Exactly four identical red apples | reviewed / verified | planned |
| ew-0135 | five / numeral / пять | I have five apples. → У меня пять яблок. | /faɪv/ (high) | прямая CMUdict-запись | Exactly five identical red apples | reviewed / verified | planned |
| ew-0136 | six / numeral / шесть | I have six apples. → У меня шесть яблок. | /sɪks/ (high) | прямая CMUdict-запись | Exactly six identical red apples | reviewed / verified | planned |
| ew-0137 | seven / numeral / семь | I have seven apples. → У меня семь яблок. | /ˈsɛvən/ (high) | прямая CMUdict-запись | Exactly seven identical red apples | reviewed / verified | planned |
| ew-0138 | eight / numeral / восемь | I have eight apples. → У меня восемь яблок. | /eɪt/ (high) | прямая CMUdict-запись | Exactly eight identical red apples | reviewed / verified | planned |
| ew-0139 | nine / numeral / девять | I have nine apples. → У меня девять яблок. | /naɪn/ (high) | прямая CMUdict-запись | Exactly nine identical red apples | reviewed / verified | planned |
| ew-0140 | ten / numeral / десять | I have ten apples. → У меня десять яблок. | /tɛn/ (high) | прямая CMUdict-запись | Exactly ten identical red apples | reviewed / verified | planned |
| ew-0141 | in / preposition / в, внутри | The ball is in the box. → Мяч в коробке. | /ɪn/ (medium) | прямая CMUdict-запись | Red ball visibly inside an open blue box | reviewed / verified | planned |
| ew-0142 | on / preposition / на | The ball is on the box. → Мяч на коробке. | /ɑn/ (medium) | прямая CMUdict-запись | Red ball resting on top of a closed blue box | reviewed / verified | planned |
| ew-0143 | under / preposition / под | The ball is under the table. → Мяч под столом. | /ˈʌndɚ/ (high) | прямая CMUdict-запись | Red ball below a small table | reviewed / verified | planned |
| ew-0144 | near / preposition / недалеко от | The ball is near the box. → Мяч недалеко от коробки. | /nɪɹ/ (high) | прямая CMUdict-запись | Red ball a short visible distance from blue box | reviewed / verified | planned |
| ew-0145 | behind / preposition / за, позади | The ball is behind the box. → Мяч за коробкой. | /bɪˈhaɪnd/ (high) | прямая CMUdict-запись | Red ball partly occluded behind blue box | reviewed / verified | planned |
| ew-0146 | in front of / preposition / перед | The ball is in front of the box. → Мяч перед коробкой. | /ɪn ˈfɹʌnt əv/ (medium) | редакционная композиция | Red ball clearly in foreground in front of blue box | reviewed / verified | planned |
| ew-0147 | between / preposition / между | The ball is between the boxes. → Мяч между коробками. | /bɪˈtwin/ (medium) | прямая CMUdict-запись | Red ball centered between two blue boxes | reviewed / verified | planned |
| ew-0148 | next to / preposition / непосредственно рядом с | The ball is next to the box. → Мяч рядом с коробкой. | /ˈnɛkst tə/ (medium) | редакционная композиция | Red ball immediately beside blue box | reviewed / verified | planned |
| ew-0149 | up / adverb / вверх | The ball goes up. → Мяч поднимается вверх. | /ʌp/ (high) | прямая CMUdict-запись | Red ball moving upward, simple upward arrow | reviewed / verified | planned |
| ew-0150 | down / adverb / вниз | The ball goes down. → Мяч опускается вниз. | /daʊn/ (high) | прямая CMUdict-запись | Red ball moving downward, simple downward arrow | reviewed / verified | planned |

## Результаты проверки

- Независимая пересборка кандидата из закреплённого словаря дала побайтно идентичный JSON с SHA-256 `3446f3b9e3ab31be00bdddb1ee70aa735cd1c60bc0cad803bc908c55cddf1b4a`.
- `npm run check` — успешно: 39/39 тестов; draft content validation — 150 карточек, 150 assets, 0 draft карточек, 150 подтверждённых IPA, 0 pending, 150 planned assets; baseline — 82/82 записей, 44/44 прежних image blobs сохранены в истории. Оба draft build совпали; статический payload включает HTML, JS/CSS и полный CMUdict LICENSE, SHA-256 `700e5f8451742c8023bd77f236ea44979fc171d00967cce42a402fbad41ae4ff`. Browser QA прошла.
- Локальная проверка выполнена на Node.js `24.24.0`; проект и GitHub CI закреплены на Node.js `26.15.0`. GitHub Actions на implementation head `a778ba47785717d59e178899bed12728697c7544` в PR #2 завершился успешно: [run #34](https://github.com/dvpot/EnglishWords/actions/runs/49378474514). Push-run #33 на момент записи ещё выполняется; успешный PR-run прошёл все шаги с `npm ci`, установкой Chromium и полным `npm run check`.
- `npm run validate:release` — ожидаемо завершилась с отказом: 450 блокирующих ошибок отсутствующих файлов для 150 assets со статусом `planned`. Ошибок IPA, редакционного review или attribution gate нет.
- `git diff --check` — успешно.
- Массовая генерация изображений, merge, release build и публикация в Telegram не выполнялись.
