# Semantic search prototype — results

```
English: 5/12 in top 5, 5/12 in top 10
Swahili: 1/8 in top 5, 1/8 in top 10
Avg time: embed question 15 ms + search 37 ms
int8 index gives the same top 5 for 11/20 questions
```

Model: `Xenova/multilingual-e5-small` (q8) · Index: 31086 verses, BSB · 2026-12-16

## [en] I am anxious and worried about the future

Expected topic: *anxiety* — ✓ rank 2

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.870 | DAN 8:18 | While he was speaking with me, I fell into a deep sleep, with my face to the ground. Then he touched me, helped me to my feet, |
| 2 | 0.867 | MAT 6:34 ✓ | Therefore do not worry about tomorrow, for tomorrow will worry about itself. Today has enough trouble of its own. |
| 3 | 0.865 | PRO 23:19 | Listen, my son, and be wise, and guide your heart on the right course. |
| 4 | 0.863 | JOB 20:3 | I have heard a rebuke that insults me, and my understanding prompts a reply. |
| 5 | 0.863 | JOB 3:26 | I am not at ease or quiet; I have no rest, for trouble has come.” |
| 6 | 0.862 | 2CO 11:27 | in labor and toil and often without sleep, in hunger and thirst and often without food, in cold and exposure. |
| 7 | 0.862 | DAN 10:15 | While he was speaking these words to me, I set my face toward the ground and became speechless. |
| 8 | 0.862 | JOB 21:6 | When I remember, terror takes hold, and my body trembles in horror. |
| 9 | 0.862 | PSA 55:5 | Fear and trembling grip me, and horror has overwhelmed me. |
| 10 | 0.861 | JOB 7:13 | When I think my bed will comfort me and my couch will ease my complaint, |

## [en] someone grieving the death of a parent

Expected topic: *grief* — ✗ miss

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.846 | LUK 8:53 | And they laughed at Him, knowing that she was dead. |
| 2 | 0.845 | LUK 15:25 | Meanwhile the older son was in the field, and as he approached the house, he heard music and dancing. |
| 3 | 0.840 | PRO 29:22 | An angry man stirs up dissension, and a hot-tempered man abounds in transgression. |
| 4 | 0.839 | LUK 9:39 | A spirit keeps seizing him, and he screams abruptly. It throws him into convulsions so that he foams at the mouth. It keeps mauling him and rarely departs from him. |
| 5 | 0.838 | MAT 14:10 | and sent to have John beheaded in the prison. |
| 6 | 0.837 | JER 20:16 | May that man be like the cities that the LORD overthrew without compassion. May he hear an outcry in the morning and a battle cry at noon, |
| 7 | 0.836 | LUK 15:32 | But it was fitting to celebrate and be glad, because this brother of yours was dead and is alive again; he was lost and is found.’” |
| 8 | 0.836 | 1KI 3:20 | So she got up in the middle of the night and took my son from my side while I was asleep. She laid him in her bosom and put her dead son at my bosom. |
| 9 | 0.835 | GEN 43:29 | When Joseph looked up and saw his brother Benjamin, his own mother’s son, he asked, “Is this your youngest brother, the one you told me about?” Then he declared, “May God be gracious to you, my son.” |
| 10 | 0.835 | 2KI 4:19 | “My head! My head!” he complained to his father. So his father told a servant, “Carry him to his mother.” |

## [en] afraid of losing my job and not having enough money

Expected topic: *provision* — ✗ miss

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.877 | HEB 13:6 | So we say with confidence: “The Lord is my helper; I will not be afraid. What can man do to me?” |
| 2 | 0.868 | ISA 57:11 | Whom have you dreaded and feared, so that you lied and failed to remember Me or take this to heart? Is it not because I have long been silent that you do not fear Me? |
| 3 | 0.868 | JOB 36:18 | Be careful that no one lures you with riches; do not let a large bribe lead you astray. |
| 4 | 0.867 | LEV 19:14 | You must not curse the deaf or place a stumbling block before the blind, but you shall fear your God. I am the LORD. |
| 5 | 0.867 | JOB 11:18 | You will be secure, because there is hope, and you will look around and lie down in safety. |
| 6 | 0.866 | ECC 5:7 | For as many dreams bring futility, so do many words. Therefore, fear God. |
| 7 | 0.866 | PSA 109:22 | For I am poor and needy; my heart is wounded within me. |
| 8 | 0.864 | PSA 119:121 | I have done what is just and right; do not leave me to my oppressors. |
| 9 | 0.863 | PRO 30:9 | Otherwise, I may have too much and deny You, saying, ‘Who is the LORD?’ Or I may become poor and steal, profaning the name of my God. |
| 10 | 0.863 | JAM 5:2 | Your riches have rotted and moths have eaten your clothes. |

## [en] struggling to forgive someone who hurt me

Expected topic: *forgiveness* — ✗ miss

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.877 | 2CO 2:7 | So instead, you ought to forgive and comfort him, so that he will not be overwhelmed by excessive sorrow. |
| 2 | 0.875 | PSA 69:4 | Those who hate me without cause outnumber the hairs of my head; many are those who would destroy me— my enemies for no reason. Though I did not steal, I must repay. |
| 3 | 0.872 | PSA 85:3 | You withheld all Your fury; You turned from Your burning anger. |
| 4 | 0.871 | COL 3:14 | And over all these virtues put on love, which is the bond of perfect unity. |
| 5 | 0.871 | PSA 6:7 | My eyes fail from grief; they grow dim because of all my foes. |
| 6 | 0.871 | ISA 54:8 | In a surge of anger I hid My face from you for a moment, but with everlasting kindness I will have compassion on you,” says the LORD your Redeemer. |
| 7 | 0.870 | PSA 88:8 | You have removed my friends from me; You have made me repulsive to them; I am confined and cannot escape. |
| 8 | 0.869 | PSA 38:5 | My wounds are foul and festering because of my sinful folly. |
| 9 | 0.869 | HEB 10:30 | For we know Him who said, “Vengeance is Mine; I will repay,” and again, “The Lord will judge His people.” |
| 10 | 0.868 | JOB 16:8 | You have bound me, and it has become a witness; my frailty rises up and testifies against me. |

## [en] feeling lonely and abandoned by everyone

Expected topic: *loneliness* — ✗ miss

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.867 | PSA 38:7 | For my loins are full of burning pain, and no soundness remains in my body. |
| 2 | 0.864 | PSA 109:24 | My knees are weak from fasting, and my body grows lean and gaunt. |
| 3 | 0.861 | EZE 27:30 | They will raise their voices for you and cry out bitterly. They will throw dust on their heads and roll in ashes. |
| 4 | 0.860 | DEU 28:34 | You will be driven mad by the sights you see. |
| 5 | 0.860 | JER 9:1 | Oh, that my head were a spring of water, and my eyes a fountain of tears! I would weep day and night over the slain daughter of my people. |
| 6 | 0.859 | ISA 38:13 | I composed myself until the morning. Like a lion He breaks all my bones; from day until night You make an end of me. |
| 7 | 0.859 | LUK 21:17 | And you will be hated by everyone because of My name. |
| 8 | 0.858 | JOB 19:19 | All my best friends despise me, and those I love have turned against me. |
| 9 | 0.858 | PSA 102:4 | My heart is afflicted, and withered like grass; I even forget to eat my bread. |
| 10 | 0.858 | PSA 88:7 | Your wrath weighs heavily upon me; all Your waves have submerged me. Selah |

## [en] a young couple getting married

Expected topic: *marriage* — ✗ miss

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.834 | GEN 29:27 | Finish this week’s celebration, and we will give you the younger one in return for another seven years of work.” |
| 2 | 0.829 | MAT 25:11 | Later the other virgins arrived and said, ‘Lord, lord, open the door for us!’ |
| 3 | 0.820 | 1CO 7:37 | But the man who is firmly established in his heart and under no constraint, with control over his will and resolve in his heart not to marry the virgin, he will do well. |
| 4 | 0.818 | ISA 62:6 | On your walls, O Jerusalem, I have posted watchmen; they will never be silent day or night. You who call on the LORD shall take no rest for yourselves, |
| 5 | 0.817 | MAT 22:11 | But when the king came in to see the guests, he spotted a man who was not dressed in wedding clothes. |
| 6 | 0.817 | LUK 14:19 | Another said, ‘I have bought five yoke of oxen, and I am going to try them out. Please excuse me.’ |
| 7 | 0.817 | DEU 22:16 | and say to the elders, “I gave my daughter in marriage to this man, but he has come to hate her. |
| 8 | 0.817 | LUK 20:30 | Then the second |
| 9 | 0.816 | JDG 19:7 | The man got up to depart, but his father-in-law persuaded him, so he stayed there that night. |
| 10 | 0.815 | EXO 2:1 | Now a man of the house of Levi married a daughter of Levi, |

## [en] a sick person who needs healing

Expected topic: *healing* — ✓ rank 1

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.874 | JAM 5:15 ✓ | And the prayer offered in faith will restore the one who is sick. The Lord will raise him up. If he has sinned, he will be forgiven. |
| 2 | 0.863 | LEV 13:3 | The priest is to examine the infection on his skin, and if the hair in the infection has turned white and the sore appears to be deeper than the skin, it is a skin disease. After the priest examines him, he must pronounce him unclean. |
| 3 | 0.862 | LEV 13:13 | the priest shall examine him, and if the disease has covered his entire body, he is to pronounce the infected person clean. Since it has all turned white, he is clean. |
| 4 | 0.861 | MAR 5:26 | She had borne much agony under the care of many physicians and had spent all she had, but to no avail. Instead, her condition had only grown worse. |
| 5 | 0.860 | LEV 14:3 | The priest is to go outside the camp to examine him, and if the skin disease of the afflicted person has healed, |
| 6 | 0.859 | MAT 8:16 | When evening came, many who were demon-possessed were brought to Jesus, and He drove out the spirits with a word and healed all the sick. |
| 7 | 0.858 | LEV 13:46 | As long as he has the infection, he remains unclean. He must live alone in a place outside the camp. |
| 8 | 0.858 | LEV 13:10 | The priest will examine him, and if there is a white swelling on the skin that has turned the hair white, and there is raw flesh in the swelling, |
| 9 | 0.856 | PHI 2:28 | Therefore I am all the more eager to send him, so that when you see him again you may rejoice, and I may be less anxious. |
| 10 | 0.856 | JOH 5:5 | One man there had been an invalid for thirty-eight years. |

## [en] feeling guilty and ashamed about my sins

Expected topic: *guilt* — ✗ miss

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.887 | JOB 31:34 | because I greatly feared the crowds and the contempt of the clans terrified me, so that I kept silent and would not go outside— |
| 2 | 0.883 | PSA 69:20 | Insults have broken my heart, and I am in despair. I looked for sympathy, but there was none, for comforters, but I found no one. |
| 3 | 0.882 | EZR 9:6 | and said: “O my God, I am ashamed and embarrassed to lift up my face to You, my God, because our iniquities are higher than our heads, and our guilt has reached the heavens. |
| 4 | 0.880 | LAM 3:5 | He has besieged me and surrounded me with bitterness and hardship. |
| 5 | 0.880 | PSA 69:4 | Those who hate me without cause outnumber the hairs of my head; many are those who would destroy me— my enemies for no reason. Though I did not steal, I must repay. |
| 6 | 0.880 | JOB 10:14 | If I sinned, You would take note, and would not acquit me of my iniquity. |
| 7 | 0.879 | PSA 40:13 | Be pleased, O LORD, to deliver me; hurry, O LORD, to help me. |
| 8 | 0.878 | DEU 9:17 | So I took the two tablets and threw them out of my hands, shattering them before your eyes. |
| 9 | 0.877 | DAN 9:9 | To the Lord our God belong compassion and forgiveness, even though we have rebelled against Him |
| 10 | 0.876 | PSA 102:10 | because of Your indignation and wrath, for You have picked me up and cast me aside. |

## [en] giving thanks to God for a good harvest

Expected topic: *harvest* — ✓ rank 2

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.886 | PSA 147:8 | who covers the sky with clouds, who prepares rain for the earth, who makes grass to grow on the hills. |
| 2 | 0.885 | 2CO 9:10 ✓ | Now He who supplies seed to the sower and bread for food will supply and multiply your store of seed and will increase the harvest of your righteousness. |
| 3 | 0.884 | PSA 136:1 | Give thanks to the LORD, for He is good. His loving devotion endures forever. |
| 4 | 0.881 | PSA 107:2 | Let the redeemed of the LORD say so, whom He has redeemed from the hand of the enemy |
| 5 | 0.878 | PSA 107:22 | Let them offer sacrifices of thanksgiving and declare His works with rejoicing. |
| 6 | 0.878 | PRO 3:9 | Honor the LORD with your wealth and with the firstfruits of all your harvest; |
| 7 | 0.877 | 1CH 16:34 | Give thanks to the LORD, for He is good; His loving devotion endures forever. |
| 8 | 0.876 | PSA 107:9 | For He satisfies the thirsty and fills the hungry with good things. |
| 9 | 0.875 | GAL 6:10 | Therefore, as we have opportunity, let us do good to everyone, and especially to the family of faith. |
| 10 | 0.874 | HAG 1:7 | This is what the LORD of Hosts says: “Consider carefully your ways. |

## [en] a young person deciding about their future

Expected topic: *future* — ✗ miss

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.834 | ECC 4:15 | I saw that all who lived and walked under the sun followed this second one, the youth who succeeded the king. |
| 2 | 0.833 | PRO 7:7 | I saw among the simple, I noticed among the youths, a young man lacking judgment, |
| 3 | 0.828 | GEN 24:56 | But he replied, “Do not delay me, since the LORD has made my journey a success. Send me on my way so that I may go to my master.” |
| 4 | 0.827 | PRO 23:19 | Listen, my son, and be wise, and guide your heart on the right course. |
| 5 | 0.826 | PHI 3:14 | I press on toward the goal to win the prize of God’s heavenly calling in Christ Jesus. |
| 6 | 0.826 | JAM 4:14 | You do not even know what will happen tomorrow! What is your life? You are a mist that appears for a little while and then vanishes. |
| 7 | 0.826 | JOB 20:10 | His sons will seek the favor of the poor, for his own hands must return his wealth. |
| 8 | 0.824 | PRO 18:1 | He who isolates himself pursues selfish desires; he rebels against all sound judgment. |
| 9 | 0.824 | ISA 47:12 | So take your stand with your spells and with your many sorceries, with which you have wearied yourself from your youth. Perhaps you will succeed; perhaps you will inspire terror! |
| 10 | 0.824 | LUK 15:14 | After he had spent all he had, a severe famine swept through that country, and he began to be in need. |

## [en] tired and exhausted, I need rest

Expected topic: *rest* — ✓ rank 3

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.875 | PRO 24:33 | A little sleep, a little slumber, a little folding of the hands to rest, |
| 2 | 0.872 | PSA 109:23 | I am fading away like a lengthening shadow; I am shaken off like a locust. |
| 3 | 0.870 | MAT 11:29 ✓ | Take My yoke upon you and learn from Me; for I am gentle and humble in heart, and you will find rest for your souls. |
| 4 | 0.867 | JOB 3:13 | For now I would be lying down in peace; I would be asleep and at rest |
| 5 | 0.865 | PSA 4:8 | I will lie down and sleep in peace, for You alone, O LORD, make me dwell in safety. |
| 6 | 0.865 | JOB 3:26 | I am not at ease or quiet; I have no rest, for trouble has come.” |
| 7 | 0.864 | PSA 102:4 | My heart is afflicted, and withered like grass; I even forget to eat my bread. |
| 8 | 0.863 | ISA 21:4 | My heart falters; fear makes me tremble. The twilight of my desire has turned to horror. |
| 9 | 0.862 | JOB 7:4 | When I lie down I think: ‘When will I get up?’ But the night drags on, and I toss and turn until dawn. |
| 10 | 0.861 | JOB 32:19 | Behold, my belly is like unvented wine; it is about to burst like a new wineskin. |

## [en] dedicating a newborn baby to God

Expected topic: *child* — ✓ rank 2

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.882 | ISA 66:10 | Be glad for Jerusalem and rejoice over her, all who love her. Rejoice greatly with her, all who mourn over her, |
| 2 | 0.878 | 1SA 1:28 ✓ | I now dedicate the boy to the LORD. For as long as he lives, he is dedicated to the LORD.” So they worshiped the LORD there. |
| 3 | 0.873 | RUT 4:15 | He will renew your life and sustain you in your old age. For your daughter-in-law, who loves you and is better to you than seven sons, has given him birth.” |
| 4 | 0.872 | LUK 2:13 | And suddenly there appeared with the angel a great multitude of the heavenly host, praising God and saying: |
| 5 | 0.872 | JDG 13:7 | But he said to me, ‘Behold, you will conceive and give birth to a son. Now, therefore, do not drink wine or strong drink, and do not eat anything unclean, because the boy will be a Nazirite to God from the womb until the day of his death.’” |
| 6 | 0.872 | 1SA 2:20 | And Eli would bless Elkanah and his wife, saying, “May the LORD give you children by this woman in place of the one she dedicated to the LORD.” Then they would go home. |
| 7 | 0.872 | MAT 1:22 | All this took place to fulfill what the Lord had said through the prophet: |
| 8 | 0.871 | LUK 1:45 | Blessed is she who has believed that the Lord’s word to her will be fulfilled.” |
| 9 | 0.869 | PSA 22:9 | Yet You brought me forth from the womb; You made me secure at my mother’s breast. |
| 10 | 0.869 | LUK 1:36 | Look, even Elizabeth your relative has conceived a son in her old age, and she who was called barren is in her sixth month. |

## [sw] Nina wasiwasi kuhusu kesho

Expected topic: *anxiety* — ✓ rank 5

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.839 | PSA 90:7 | For we are consumed by Your anger and terrified by Your wrath. |
| 2 | 0.835 | DAN 8:18 | While he was speaking with me, I fell into a deep sleep, with my face to the ground. Then he touched me, helped me to my feet, |
| 3 | 0.831 | LUK 12:4 | I tell you, My friends, do not be afraid of those who kill the body and after that can do no more. |
| 4 | 0.831 | PSA 88:16 | Your wrath has swept over me; Your terrors have destroyed me. |
| 5 | 0.829 | MAT 6:34 ✓ | Therefore do not worry about tomorrow, for tomorrow will worry about itself. Today has enough trouble of its own. |
| 6 | 0.829 | EZE 7:9 | I will not look on you with pity, nor will I spare you, but I will punish you for your ways and for the abominations among you. Then you will know that it is I, the LORD, who strikes the blow. |
| 7 | 0.829 | JER 26:5 | and if you do not listen to the words of My servants the prophets, whom I have sent you again and again even though you did not listen, |
| 8 | 0.829 | PSA 23:5 | You prepare a table before me in the presence of my enemies. You anoint my head with oil; my cup overflows. |
| 9 | 0.827 | JOB 3:25 | For the thing I feared has overtaken me, and what I dreaded has befallen me. |
| 10 | 0.826 | MAT 10:28 | Do not be afraid of those who kill the body but cannot kill the soul. Instead, fear the One who can destroy both soul and body in hell. |

## [sw] Mtu amefiwa na mama yake

Expected topic: *grief* — ✗ miss

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.822 | 2TI 2:12 | if we endure, we will also reign with Him; if we deny Him, He will also deny us; |
| 2 | 0.817 | 2KI 4:21 | And she went up and laid him on the bed of the man of God. Then she shut the door and went out. |
| 3 | 0.816 | JDG 5:28 | Sisera’s mother looked through the window; she peered through the lattice and lamented: ‘Why is his chariot so long in coming? What has delayed the clatter of his chariots?’ |
| 4 | 0.814 | LUK 7:14 | Then He went up and touched the coffin, and those carrying it stood still. “Young man,” He said, “I tell you, get up!” |
| 5 | 0.811 | MAR 1:31 | So He went to her, took her by the hand, and helped her up. The fever left her, and she began to serve them. |
| 6 | 0.811 | LEV 20:13 | If a man lies with a man as with a woman, they have both committed an abomination. They must surely be put to death; their blood is upon them. |
| 7 | 0.811 | MAT 22:26 | The same thing happened to the second and third brothers, down to the seventh. |
| 8 | 0.810 | DEU 21:13 | and put aside the clothing of her captivity. After she has lived in your house a full month and mourned her father and mother, you may have relations with her and be her husband, and she shall be your wife. |
| 9 | 0.810 | 2SA 14:5 | “What troubles you?” the king asked her. “Indeed,” she said, “I am a widow, for my husband is dead. |
| 10 | 0.810 | JOB 21:25 | Yet another man dies in the bitterness of his soul, having never tasted prosperity. |

## [sw] Nimepoteza kazi na sina pesa

Expected topic: *provision* — ✗ miss

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.839 | JOB 3:14 | with kings and counselors of the earth, who built for themselves cities now in ruins, |
| 2 | 0.839 | JOB 3:26 | I am not at ease or quiet; I have no rest, for trouble has come.” |
| 3 | 0.836 | JER 4:24 | I looked at the mountains, and behold, they were quaking; all the hills were swaying. |
| 4 | 0.833 | JOB 10:13 | Yet You concealed these things in Your heart, and I know that this was in Your mind: |
| 5 | 0.833 | PSA 69:3 | I am weary from my crying; my throat is parched. My eyes fail, looking for my God. |
| 6 | 0.833 | ISA 43:23 | You have not brought Me sheep for burnt offerings, nor honored Me with your sacrifices. I have not burdened you with offerings, nor wearied you with frankincense. |
| 7 | 0.831 | PSA 88:9 | My eyes grow dim with grief. I call to You daily, O LORD; I spread out my hands to You. |
| 8 | 0.831 | 2SA 22:25 | So the LORD has repaid me according to my righteousness, according to my cleanness in His sight. |
| 9 | 0.831 | JER 26:5 | and if you do not listen to the words of My servants the prophets, whom I have sent you again and again even though you did not listen, |
| 10 | 0.830 | PRO 1:25 | because you neglected all my counsel, and wanted none of my correction, |

## [sw] Siwezi kumsamehe mtu aliyeniumiza

Expected topic: *forgiveness* — ✗ miss

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.832 | PSA 31:9 | Be merciful to me, O LORD, for I am in distress; my eyes fail from sorrow, my soul and body as well. |
| 2 | 0.831 | PSA 55:13 | But it is you, a man like myself, my companion and close friend. |
| 3 | 0.831 | JOB 19:8 | He has blocked my way so I cannot pass; He has veiled my paths with darkness. |
| 4 | 0.831 | PSA 88:9 | My eyes grow dim with grief. I call to You daily, O LORD; I spread out my hands to You. |
| 5 | 0.830 | MAT 10:39 | Whoever finds his life will lose it, and whoever loses his life for My sake will find it. |
| 6 | 0.830 | LAM 3:7 | He has walled me in so I cannot escape; He has weighed me down with chains. |
| 7 | 0.830 | JOB 30:20 | I cry out to You for help, but You do not answer; when I stand up, You merely look at me. |
| 8 | 0.830 | PSA 69:6 | May those who hope in You not be ashamed through me, O Lord GOD of Hosts; may those who seek You not be dishonored through me, O God of Israel. |
| 9 | 0.830 | PSA 101:4 | A perverse heart shall depart from me; I will know nothing of evil. |
| 10 | 0.830 | ISA 38:18 | For Sheol cannot thank You; Death cannot praise You. Those who descend to the Pit cannot hope for Your faithfulness. |

## [sw] Najisikia mpweke na nimeachwa

Expected topic: *loneliness* — ✗ miss

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.842 | HAB 3:17 | Though the fig tree does not bud and no fruit is on the vines, though the olive crop fails and the fields produce no food, though the sheep are cut off from the fold and no cattle are in the stalls, |
| 2 | 0.840 | JOB 42:5 | My ears had heard of You, but now my eyes have seen You. |
| 3 | 0.838 | JOB 3:14 | with kings and counselors of the earth, who built for themselves cities now in ruins, |
| 4 | 0.838 | PSA 88:16 | Your wrath has swept over me; Your terrors have destroyed me. |
| 5 | 0.837 | JOB 16:9 | His anger has torn me and opposed me; He gnashes His teeth at me. My adversary pierces me with His eyes. |
| 6 | 0.837 | JOB 4:15 | Then a spirit glided past my face, and the hair on my body bristled. |
| 7 | 0.837 | EZE 16:63 | so that when I make atonement for all you have done, you will remember and be ashamed and never again open your mouth because of your disgrace, declares the Lord GOD.” |
| 8 | 0.836 | SOL 5:2 | I sleep, but my heart is awake. A sound! My beloved is knocking: “Open to me, my sister, my darling, my dove, my flawless one. My head is drenched with dew, my hair with the dampness of the night.” |
| 9 | 0.835 | EZE 3:13 | It was the sound of the wings of the living creatures brushing against one another and the sound of the wheels beside them, a great rumbling sound. |
| 10 | 0.835 | 2SA 22:40 | You have armed me with strength for battle; You have subdued my foes beneath me. |

## [sw] Harusi ya vijana wawili

Expected topic: *marriage* — ✗ miss

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.821 | LUK 17:34 | I tell you, on that night two people will be in one bed: One will be taken and the other left. |
| 2 | 0.821 | MAT 25:10 | But while they were on their way to buy it, the bridegroom arrived. Those who were ready went in with him to the wedding banquet, and the door was shut. |
| 3 | 0.820 | ISA 62:6 | On your walls, O Jerusalem, I have posted watchmen; they will never be silent day or night. You who call on the LORD shall take no rest for yourselves, |
| 4 | 0.820 | LUK 20:30 | Then the second |
| 5 | 0.819 | GEN 42:33 | Then the man who is lord of the land said to us, ‘This is how I will know whether you are honest: Leave one brother with me, take food to relieve the hunger of your households, and go. |
| 6 | 0.817 | MAT 24:41 | Two women will be grinding at the mill: one will be taken and the other left. |
| 7 | 0.816 | SOL 5:2 | I sleep, but my heart is awake. A sound! My beloved is knocking: “Open to me, my sister, my darling, my dove, my flawless one. My head is drenched with dew, my hair with the dampness of the night.” |
| 8 | 0.814 | SOL 8:5 | Who is this coming up from the wilderness, leaning on her beloved? I roused you under the apple tree; there your mother conceived you; there she travailed and brought you forth. |
| 9 | 0.814 | HEB 13:3 | Remember those in prison as if you were bound with them, and those who are mistreated as if you were suffering with them. |
| 10 | 0.814 | HOS 4:12 | My people consult their wooden idols, and their divining rods inform them. For a spirit of prostitution leads them astray and they have played the harlot against their God. |

## [sw] Mgonjwa anahitaji uponyaji

Expected topic: *healing* — ✗ miss

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.852 | LUK 1:77 | to give to His people the knowledge of salvation through the forgiveness of their sins, |
| 2 | 0.840 | PSA 115:6 | they have ears, but cannot hear; they have noses, but cannot smell; |
| 3 | 0.837 | 2TI 2:12 | if we endure, we will also reign with Him; if we deny Him, He will also deny us; |
| 4 | 0.836 | HEB 9:28 | so also Christ was offered once to bear the sins of many; and He will appear a second time, not to bear sin, but to bring salvation to those who eagerly await Him. |
| 5 | 0.835 | EPH 4:2 | with all humility and gentleness, with patience, bearing with one another in love, |
| 6 | 0.835 | ROM 2:18 | if you know His will and approve of what is superior because you are instructed by the law; |
| 7 | 0.834 | LEV 13:45 | A diseased person must wear torn clothes and let his hair hang loose, and he must cover his mouth and cry out, ‘Unclean, unclean!’ |
| 8 | 0.833 | JOB 11:14 | if you put away the iniquity in your hand, and allow no injustice to dwell in your tents, |
| 9 | 0.832 | COL 1:11 | being strengthened with all power according to His glorious might so that you may have full endurance and patience, and joyfully |
| 10 | 0.832 | PRO 31:8 | Open your mouth for those with no voice, for the cause of all the dispossessed. |

## [sw] Nimechoka sana, nahitaji pumziko

Expected topic: *rest* — ✗ miss

| # | Score | Ref | Text |
|---|---|---|---|
| 1 | 0.846 | PSA 69:3 | I am weary from my crying; my throat is parched. My eyes fail, looking for my God. |
| 2 | 0.845 | PSA 38:5 | My wounds are foul and festering because of my sinful folly. |
| 3 | 0.845 | PSA 109:23 | I am fading away like a lengthening shadow; I am shaken off like a locust. |
| 4 | 0.844 | PSA 38:11 | My beloved and friends shun my disease, and my kinsmen stand at a distance. |
| 5 | 0.843 | JOB 17:1 | “My spirit is broken; my days are extinguished; the grave awaits me. |
| 6 | 0.843 | PSA 102:4 | My heart is afflicted, and withered like grass; I even forget to eat my bread. |
| 7 | 0.843 | JOB 3:26 | I am not at ease or quiet; I have no rest, for trouble has come.” |
| 8 | 0.841 | JOB 30:20 | I cry out to You for help, but You do not answer; when I stand up, You merely look at me. |
| 9 | 0.841 | PRO 24:33 | A little sleep, a little slumber, a little folding of the hands to rest, |
| 10 | 0.840 | JOB 32:19 | Behold, my belly is like unvented wine; it is about to burst like a new wineskin. |

