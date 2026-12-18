# Semantic search: test results

54 searches from test-searches.json. "Top 5": an expected passage is among the first 5 results shown.

| Setup | story (top 1 / top 5) | detail (top 1 / top 5) | quote (top 1 / top 5) | topic (top 1 / top 5) | swahili (top 1 / top 5) | all top 5 | ms per search |
|---|---|---|---|---|---|---|---|
| meaning only (before) | 15 / 20 of 21 | 5 / 5 of 6 | 11 / 12 of 13 | 3 / 3 of 3 | 2 / 6 of 11 | **46/54** | 32 |
| + keywords | 14 / 19 of 21 | 5 / 5 of 6 | 13 / 13 of 13 | 3 / 3 of 3 | 2 / 6 of 11 | **46/54** | 32 |
| + sections | 18 / 21 of 21 | 4 / 5 of 6 | 7 / 12 of 13 | 3 / 3 of 3 | 2 / 7 of 11 | **48/54** | 30 |
| both, no full-match boost | 17 / 20 of 21 | 4 / 5 of 6 | 13 / 13 of 13 | 3 / 3 of 3 | 2 / 7 of 11 | **48/54** | 29 |
| both (app) | 17 / 20 of 21 | 4 / 5 of 6 | 13 / 13 of 13 | 3 / 3 of 3 | 2 / 7 of 11 | **48/54** | 29 |

## Each search (app setup)

| Search | Kind | Found at | First results | Top sections |
|---|---|---|---|---|
| Jesus walking on water | story | 1 | Matthew 14:28-29; John 6:19; Matthew 14:24-25 | Jesus Walks on Water; Jesus Walks on Water |
| the prodigal son | story | 1 | Luke 15:11-32; Hebrews 1:1-14; John 17:1-5 | The Parable of the Prodigal Son; The Supremacy of the Son |
| the son who wasted his inheritance and came back home | story | 4 | Joshua 19:49-51; Joshua 19:40-48; Joshua 19:1-9 | Joshua’s Inheritance; Dan’s Inheritance |
| David and Goliath | story | 1 | 1 Samuel 17:22-24; 1 Samuel 21:9-10; 1 Samuel 17:54 | David Slays Goliath; David Flees to Gath |
| feeding the five thousand | story | 1 | Matthew 14:13-21; Mark 6:30-44; John 6:1-15 | The Feeding of the Five Thousand; The Feeding of the Five Thousand |
| Peter cut off the servant's ear with a sword | detail | 5 | Acts 12:1-4; 1 Samuel 22:6-23; Ezekiel 28:11-19 | James Killed, Peter Imprisoned; Saul Slays the Priests of Nob |
| Daniel in the lions' den | story | 1 | Daniel 6:19-23; Daniel 6:24-28; Daniel 6:16 | Daniel in the Lions’ Den; Daniel Interprets the Dream |
| Jonah swallowed by a great fish | story | 1 | Jonah 1:15-17; Jonah 2:1; Jonah 2:10 | Jonah Cast into the Sea; The Sign of Jonah |
| the good Samaritan | story | 1 | Luke 10:25-37; John 4:39-42; John 4:1-26 | The Parable of the Good Samaritan; Many Samaritans Believe |
| Zacchaeus climbed a tree to see Jesus | story | 1 | Luke 19:1-10; John 21:1-14; John 20:10-18 | Jesus and Zacchaeus; Jesus Appears by the Sea of Tiberias |
| Moses parting the Red Sea | story | 1 | Exodus 14:15-31; Acts 7:30-38; Hebrews 11:23-29 | Parting the Red Sea; The Call of Moses |
| Noah builds the ark | story | 2 | Genesis 8:20-22; Genesis 6:13-22; Exodus 37:1-5 | Noah Builds an Altar; Preparing the Ark |
| the walls of Jericho fell down | story | 1 | Joshua 6:1-27; 2 Chronicles 36:15-21; Jeremiah 39:1-10 | The Walls of Jericho; The Fall of Jerusalem |
| Jesus turns water into wine | story | 6 | Matthew 14:22-33; John 6:16-21; Mark 6:45-52 | Jesus Walks on Water; Jesus Walks on Water |
| Lazarus raised from the dead | story | 4 | John 12:17; John 12:1; John 12:9-10 | The Death of Lazarus; The Plot to Kill Lazarus |
| Paul and Silas singing in prison | story | 1 | Acts 16:16-24; Judges 5:1-31; Psalms 109:1-31 | Paul and Silas Imprisoned; The Song of Deborah and Barak |
| Jesus calms the storm | story | 1 | Matthew 8:23-27; Luke 8:22-25; Mark 4:35-41 | Jesus Calms the Storm; Jesus Calms the Storm |
| parable of the sower | story | 1 | Matthew 13:18; Mark 4:11-13; Matthew 13:3 | The Parable of the Sower; The Parable of the Sower Explained |
| Abraham about to sacrifice Isaac | story | 1 | Genesis 22:1-10; Genesis 35:27-29; Genesis 21:1-8 | The Offering of Isaac; The Death of Isaac |
| Jesus washing the disciples' feet | story | 1 | John 13:1-17; Mark 11:15-19; Matthew 21:12-17 | Jesus Washes His Disciples’ Feet; Jesus Cleanses the Temple |
| his hand stuck to the sword | detail | 8 | Ezekiel 21:1-32; Judges 7:9-14; Matthew 10:34-39 | God’s Sword of Judgment; The Sword of Gideon |
| a paralysed man lowered through the roof | detail | 1 | Luke 5:17-26; Mark 2:1-12; Matthew 9:1-8 | Jesus Heals a Paralytic; Jesus Heals a Paralytic |
| woman touched the edge of his cloak and was healed | detail | 1 | Matthew 9:18-26; Mark 5:21-43; Luke 8:40-56 | The Healing Touch of Jesus; The Healing Touch of Jesus |
| God spoke in a gentle whisper after the wind and earthquake | detail | 1 | 1 Kings 19:9-18; Isaiah 25:1-12; Psalms 116:1-19 | The LORD Speaks to Elijah at Horeb; Praise to the Victorious God |
| valley of dry bones coming to life | story | 1 | Ezekiel 37:1-14; Isaiah 22:1-14; Jeremiah 7:30-34 | The Valley of Dry Bones; The Valley of Vision |
| the poor widow gave two small coins | detail | 1 | Luke 21:1-4; Mark 12:41-44; Luke 15:8-10 | The Poor Widow’s Offering; The Widow’s Offering |
| Saul blinded on the road to Damascus | story | 1 | Acts 9:1-9; Acts 9:20-22; Acts 9:26-30 | The Road to Damascus; Saul Preaches at Damascus |
| love is patient and kind | quote | 1 | 1 Corinthians 13:3-8; 1 Thessalonians 5:14; 1 John 4:17-19 | Love; Love Fulfills the Law |
| the Lord is my shepherd | quote | 1 | Psalms 23:1; Zechariah 13:7; Ezekiel 34:7-10 | The LORD Is My Shepherd; The LORD Is My Strength |
| for God so loved the world | quote | 1 | John 3:16-17; 1 John 5:4; Psalms 33:5-6 | Love Comes from God; Praise the LORD from the Heavens |
| I can do all things through Christ | quote | 1 | Philippians 4:13; Philippians 3:8; Romans 15:18 | Righteousness through Faith in Christ; God Works in All Things |
| the fruit of the Spirit | quote | 1 | Galatians 5:22; Isaiah 11:1-2; Matthew 12:33 | Walking by the Spirit; A Tree and Its Fruit |
| put on the full armor of God | quote | 1 | Ephesians 6:10-15; Ephesians 1:22; Ephesians 6:17-18 | The Full Armor of God; Ascribe Glory to the LORD |
| blessed are the poor in spirit | quote | 1 | Matthew 5:3-4; Proverbs 14:21; Psalms 41:1 | Suffering as Christians; Spiritual Blessings |
| our Father in heaven, hallowed be your name | quote | 1 | Matthew 6:9-10; Ephesians 3:15; Luke 11:2 | Our Help Is in the Name of the LORD; To Your Name Be the Glory |
| go and make disciples of all nations | quote | 1 | Matthew 28:19-20; Isaiah 56:7; Isaiah 62:10 | Witnessing to All Nations; Witnessing to All Nations |
| do not worry about tomorrow | quote | 1 | Matthew 6:31-34; Proverbs 27:1-2; Luke 12:29-30 | Do Not Worry; Do Not Worry |
| a time for everything under heaven | quote | 1 | Ecclesiastes 3:1-2; Ephesians 1:22; Acts 3:21-22 | To Everything There Is a Season; All to God’s Glory |
| trust in the Lord with all your heart | quote | 1 | Proverbs 3:5-6; Psalms 31:14; Psalms 37:3-5 | Trust in the LORD with All Your Heart; The Blessed Fear of the LORD |
| faith is being sure of what we hope for | quote | 1 | Hebrews 11:1-3; Romans 5:1-5; Galatians 3:1-9 | Faith and Assurance; The Triumph of Faith |
| my mother passed away | topic | 1 | Psalms 34:18; Matthew 5:4; 2 Corinthians 1:3-4 | A Call to Mourning; Jesus’ Mother and Brothers |
| God's faithfulness | topic | 1 | Lamentations 3:22-23; Deuteronomy 7:9; Numbers 23:19 | God Remains Faithful; The Power of Faith |
| forgiving someone who hurt you | topic | 1 | Matthew 6:14-15; Ephesians 4:31-32; Colossians 3:13 | Forgiveness; The Joy of Forgiveness |
| mwana mpotevu | swahili | 9 | James 5:14-16; Jeremiah 17:14; Psalms 103:2-3 | A Rebellious Son; Unto Us a Child Is Born |
| Yesu anatembea juu ya maji | swahili | 1 | Matthew 14:22-33; John 6:16-21; Mark 6:45-52 | Jesus Walks on Water; Jesus Walks on Water |
| Daudi anamuua Goliathi | swahili | 1 | 1 Samuel 17:38-58; 1 Samuel 23:1-6; 1 Kings 2:1-9 | David Slays Goliath; David Delivers Keilah |
| Bwana ndiye mchungaji wangu | swahili | 7 | Matthew 28:20; Isaiah 41:10; Psalms 139:7-10 | The LORD Is My Strength; The LORD Is My Shepherd |
| upendo huvumilia, upendo hufadhili | swahili | 2 | Song of Songs 1:1; 1 Corinthians 13:1-13; Romans 13:8-10 | The Bride Confesses Her Love; Love |
| Yesu anageuza maji kuwa divai | swahili | 24 | John 3:16; Romans 10:9-10; Ephesians 2:8-9 | Jesus Walks on Water; Jesus Walks on Water |
| Msamaria mwema | swahili | 24 | James 3:5-10; Proverbs 18:21; Ephesians 4:29 | Judgment on Samaria; The Siege and Famine of Samaria |
| Danieli katika tundu la simba | swahili | 4 | Daniel 2:24-45; Matthew 5:1-2; Exodus 24:12-18 | Daniel Interprets the Dream; The Sermon on the Mount |
| Yesu anatuliza dhoruba | swahili | 2 | Luke 22:47-53; Luke 8:22-25; Mark 14:43-52 | The Betrayal of Jesus; Jesus Calms the Storm |
| nimefiwa na mama yangu | swahili | 4 | Psalms 68:5; Isaiah 54:5; Psalms 147:3 | Weeping and Mourning; Amaziah Accuses Amos |
| usiwe na wasiwasi kuhusu kesho | swahili | 2 | Philippians 4:6-7; Matthew 6:34; 1 Peter 5:7 | Do Not Worry; Do Not Worry |
