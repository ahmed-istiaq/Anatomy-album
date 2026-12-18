// Study notes for every part of the Detailed model.
// Specific notes (muscles, bones, nerves, brain, vessels ...) are looked up by name; anything left gets a
// general note built from the part's name and type, flagged auto:true so the sheet says so.
// Short revision notes from standard anatomy. Always check your own textbook for exam answers.
(function () {
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const low = s => s.charAt(0).toLowerCase() + s.slice(1);
  const rxc = new Map();
  const at = (text, key) => { let r = rxc.get(key); if (!r) { r = new RegExp('\\b' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); rxc.set(key, r); } return r.test(text); };

  // key | origin and insertion | action | nerve | [blood supply] | [clinical]
  const MUSCLE = [
    // Shoulder and arm
    'trapezius|Occipital bone, ligamentum nuchae and spines of C7 to T12 → lateral third of clavicle, acromion and spine of scapula.|Elevates, retracts and rotates the scapula; steadies the shoulder girdle.|Spinal accessory nerve (CN XI), with C3–C4 for pain and position sense.|Transverse cervical and dorsal scapular arteries.',
    'deltoid|Lateral third of clavicle, acromion and spine of scapula → deltoid tuberosity of humerus.|Abducts the arm from 15° to 90°. Clavicular fibres flex and medially rotate, spinal fibres extend and laterally rotate.|Axillary nerve (C5–C6).|Posterior circumflex humeral artery.|Axillary nerve injury (surgical neck fracture) flattens the shoulder and gives a patch of numbness over the deltoid.',
    'pectoralis major|Clavicle, sternum and upper six costal cartilages → lateral lip of the bicipital groove.|Adducts and medially rotates the arm; clavicular part flexes it.|Medial and lateral pectoral nerves (C5–T1).|Pectoral branch of thoraco-acromial artery, internal thoracic perforators.',
    'pectoralis minor|Ribs 3 to 5 → coracoid process of scapula.|Draws the scapula forward and down; lifts ribs in forced inspiration.|Medial pectoral nerve (C8–T1).|Pectoral branch of thoraco-acromial artery.',
    'subclavius|First rib → underside of the clavicle.|Steadies and depresses the clavicle.|Nerve to subclavius (C5–C6).|Clavicular branch of thoraco-acromial artery.',
    'serratus anterior|Outer surface of ribs 1 to 8 → medial border of scapula.|Protracts the scapula and rotates it upward so the arm can be raised above the shoulder.|Long thoracic nerve (C5–C7).|Lateral thoracic and thoracodorsal arteries.|Long thoracic nerve injury (e.g. mastectomy) causes a winged scapula.',
    'rhomboid major|Spines of T2 to T5 → medial border of scapula below its spine.|Retracts the scapula and braces it against the chest wall.|Dorsal scapular nerve (C4–C5).|Dorsal scapular artery.',
    'rhomboid minor|Ligamentum nuchae and spines of C7 and T1 → medial border of scapula at the root of its spine.|Retracts and braces the scapula.|Dorsal scapular nerve (C4–C5).|Dorsal scapular artery.',
    'levator scapulae|Transverse processes of C1 to C4 → superior angle of scapula.|Elevates the scapula and tilts its glenoid cavity downward.|Dorsal scapular nerve and C3–C4.|Dorsal scapular and transverse cervical arteries.',
    'supraspinatus|Supraspinous fossa → superior facet of greater tubercle.|Starts abduction (first 15°) and holds the humeral head in the glenoid. Part of the rotator cuff.|Suprascapular nerve (C5–C6).|Suprascapular artery.|The commonest rotator cuff tear; painful arc between 60° and 120° of abduction.',
    'infraspinatus|Infraspinous fossa → middle facet of greater tubercle.|Laterally rotates the arm; rotator cuff.|Suprascapular nerve (C5–C6).|Suprascapular and circumflex scapular arteries.',
    'teres minor|Upper lateral border of scapula → inferior facet of greater tubercle.|Laterally rotates the arm; rotator cuff.|Axillary nerve (C5–C6).|Circumflex scapular artery.',
    'subscapularis|Subscapular fossa → lesser tubercle of humerus.|Medially rotates the arm; the largest rotator cuff muscle and a main anterior stabiliser of the shoulder.|Upper and lower subscapular nerves (C5–C7).|Subscapular artery.',
    'teres major|Inferior angle of scapula → medial lip of the bicipital groove.|Adducts and medially rotates the arm.|Lower subscapular nerve (C5–C6).|Circumflex scapular and subscapular arteries.',
    'coracobrachialis|Coracoid process → middle of the medial humeral shaft.|Flexes and adducts the arm.|Musculocutaneous nerve (C5–C7), which pierces it.|Brachial artery branches.',
    'biceps brachii|Long head from supraglenoid tubercle, short head from coracoid process → radial tuberosity and bicipital aponeurosis.|Supinates the forearm and flexes the elbow (also weakly flexes the shoulder).|Musculocutaneous nerve (C5–C6).|Brachial artery.|Long head tendon rupture gives the "Popeye" bulge.',
    'brachialis|Distal half of anterior humerus → ulnar tuberosity.|The main flexor of the elbow, in any forearm position.|Musculocutaneous nerve, plus a small radial nerve part.|Brachial and radial recurrent arteries.',
    'triceps brachii|Long head from infraglenoid tubercle, lateral and medial heads from posterior humerus → olecranon.|Extends the elbow; long head also extends and adducts the shoulder.|Radial nerve (C6–C8).|Deep brachial artery.|The triceps reflex tests C7.',
    'anconeus|Lateral epicondyle of humerus → olecranon and upper ulna.|Helps extend the elbow and steadies the ulna in pronation.|Radial nerve.|Middle collateral artery.',
    // Forearm
    'brachioradialis|Lateral supracondylar ridge → styloid process of radius.|Flexes the elbow, best in the mid-prone position.|Radial nerve (C5–C6), though it lies in the flexor compartment.|Radial recurrent artery.',
    'pronator teres|Medial epicondyle and coronoid process → middle of lateral radius.|Pronates the forearm and helps flex the elbow.|Median nerve (C6–C7), which passes between its two heads.|Ulnar artery branches.',
    'flexor carpi radialis|Medial epicondyle → bases of 2nd and 3rd metacarpals.|Flexes and abducts the wrist.|Median nerve (C6–C7).|Radial artery.|Its tendon is the landmark for the radial pulse and the median nerve at the wrist.',
    'palmaris longus|Medial epicondyle → flexor retinaculum and palmar aponeurosis.|Weakly flexes the wrist and tenses the palmar aponeurosis.|Median nerve (C7–C8).|Ulnar artery.|Absent in about 14% of people; a common tendon graft.',
    'flexor carpi ulnaris|Medial epicondyle and olecranon → pisiform, hamate and 5th metacarpal.|Flexes and adducts the wrist.|Ulnar nerve (C7–C8).|Ulnar artery.',
    'flexor digitorum superficialis|Medial epicondyle, coronoid process and radius → sides of middle phalanges of fingers 2 to 5.|Flexes the proximal interphalangeal joints.|Median nerve (C7–T1).|Ulnar and radial arteries.',
    'flexor digitorum profundus|Upper ulna and interosseous membrane → bases of distal phalanges 2 to 5.|Flexes the distal interphalangeal joints (the only flexor of these joints).|Ulnar nerve for the medial half, anterior interosseous (median) for the lateral half.|Anterior interosseous and ulnar arteries.',
    'flexor pollicis longus|Anterior radius and interosseous membrane → base of the thumb distal phalanx.|Flexes the interphalangeal joint of the thumb.|Anterior interosseous nerve (median).|Anterior interosseous artery.',
    'pronator quadratus|Distal anterior ulna → distal anterior radius.|Pronates the forearm; binds the radius and ulna.|Anterior interosseous nerve (median).|Anterior interosseous artery.',
    'extensor carpi radialis longus|Lateral supracondylar ridge → base of 2nd metacarpal.|Extends and abducts the wrist.|Radial nerve (C6–C7).|Radial artery.',
    'extensor carpi radialis brevis|Lateral epicondyle → base of 3rd metacarpal.|Extends and abducts the wrist; steadies it during grip.|Deep branch of radial nerve (posterior interosseous).|Radial artery.|Overuse gives tennis elbow (lateral epicondylitis).',
    'extensor carpi ulnaris|Lateral epicondyle and ulna → base of 5th metacarpal.|Extends and adducts the wrist.|Posterior interosseous nerve (radial).|Posterior interosseous artery.',
    'extensor digitorum|Lateral epicondyle → extensor expansions of fingers 2 to 5.|Extends the fingers at the metacarpophalangeal joints.|Posterior interosseous nerve (radial).|Posterior interosseous artery.',
    'extensor digiti minimi|Common extensor origin → extensor expansion of the little finger.|Extends the little finger.|Posterior interosseous nerve (radial).|Posterior interosseous artery.',
    'extensor indicis|Posterior ulna → extensor expansion of the index finger.|Extends the index finger independently (pointing).|Posterior interosseous nerve (radial).|Posterior interosseous artery.',
    'supinator|Lateral epicondyle, supinator crest of ulna → upper lateral radius.|Supinates the forearm.|Deep branch of radial nerve, which runs through the muscle.|Recurrent interosseous and radial recurrent arteries.|The nerve can be compressed here (supinator syndrome).',
    'abductor pollicis longus|Posterior radius, ulna and interosseous membrane → base of 1st metacarpal.|Abducts and extends the thumb.|Posterior interosseous nerve (radial).|Posterior interosseous artery.|With extensor pollicis brevis it forms the anatomical snuffbox border and is involved in de Quervain tenosynovitis.',
    'extensor pollicis brevis|Posterior radius → base of the thumb proximal phalanx.|Extends the thumb at the metacarpophalangeal joint.|Posterior interosseous nerve (radial).|Posterior interosseous artery.',
    'extensor pollicis longus|Posterior ulna → base of the thumb distal phalanx.|Extends the thumb; its tendon forms the medial border of the anatomical snuffbox.|Posterior interosseous nerve (radial).|Posterior interosseous artery.',
    // Hand
    'abductor pollicis brevis|Flexor retinaculum, scaphoid and trapezium → base of thumb proximal phalanx.|Abducts the thumb (thenar muscle).|Recurrent branch of median nerve (C8–T1).|Superficial palmar arch.|Wasting of the thenar eminence is a sign of carpal tunnel syndrome.',
    'flexor pollicis brevis|Flexor retinaculum and trapezium → base of thumb proximal phalanx.|Flexes the thumb at the metacarpophalangeal joint.|Median nerve (superficial head) and ulnar nerve (deep head).|Superficial palmar arch.',
    'opponens pollicis|Flexor retinaculum and trapezium → lateral 1st metacarpal.|Opposes the thumb, which is the movement that makes the human grip.|Recurrent branch of median nerve.|Superficial palmar arch.',
    'adductor pollicis|Capitate and 3rd metacarpal (oblique head), 3rd metacarpal shaft (transverse head) → thumb proximal phalanx.|Adducts the thumb toward the palm.|Deep branch of ulnar nerve (C8–T1).|Deep palmar arch.|Weakness gives Froment sign in ulnar nerve palsy.',
    'abductor digiti minimi of hand|Pisiform → base of little finger proximal phalanx.|Abducts the little finger (hypothenar muscle).|Deep branch of ulnar nerve.|Ulnar artery.',
    'flexor digiti minimi brevis of hand|Hook of hamate → base of little finger proximal phalanx.|Flexes the little finger.|Deep branch of ulnar nerve.|Ulnar artery.',
    'opponens digiti minimi of hand|Hook of hamate → medial 5th metacarpal.|Draws the 5th metacarpal forward to deepen the palm.|Deep branch of ulnar nerve.|Ulnar artery.',
    'lumbricals of hand|Tendons of flexor digitorum profundus → extensor expansions of fingers 2 to 5.|Flex the metacarpophalangeal joints and extend the interphalangeal joints.|Median nerve for the lateral two, ulnar nerve for the medial two.|Palmar arches.',
    'dorsal interossei of hand|Adjacent sides of metacarpals → extensor expansions and proximal phalanges.|Abduct the fingers away from the middle finger (DAB).|Deep branch of ulnar nerve (T1).|Palmar metacarpal arteries.',
    'palmar interossei of hand|Palmar sides of the 2nd, 4th and 5th metacarpals → extensor expansions.|Adduct the fingers toward the middle finger (PAD).|Deep branch of ulnar nerve (T1).|Palmar metacarpal arteries.',
    // Thigh and hip
    'gluteus maximus|Ilium behind the posterior gluteal line, sacrum and coccyx → iliotibial tract and gluteal tuberosity.|Extends and laterally rotates the hip; important for climbing and standing from sitting.|Inferior gluteal nerve (L5–S2).|Inferior and superior gluteal arteries.',
    'gluteus medius|External ilium between the gluteal lines → lateral greater trochanter.|Abducts the hip and tilts the pelvis to keep it level when walking.|Superior gluteal nerve (L4–S1).|Superior gluteal artery.|Paralysis gives a Trendelenburg gait: the pelvis drops on the opposite side.',
    'gluteus minimus|External ilium below the gluteus medius → anterior greater trochanter.|Abducts and medially rotates the hip; keeps the pelvis level.|Superior gluteal nerve (L4–S1).|Superior gluteal artery.',
    'piriformis|Anterior sacrum → upper greater trochanter.|Laterally rotates the extended hip; landmark of the gluteal region.|Nerve to piriformis (S1–S2).|Superior and inferior gluteal arteries.|The sciatic nerve usually leaves the pelvis below it; compression is called piriformis syndrome.',
    'obturator internus|Inner surface of the obturator membrane → medial greater trochanter.|Laterally rotates the hip.|Nerve to obturator internus (L5–S1).|Obturator and internal pudendal arteries.',
    'obturator externus|Outer surface of the obturator membrane → trochanteric fossa.|Laterally rotates the hip.|Obturator nerve (L3–L4).|Obturator artery.',
    'gemellus superior|Ischial spine → greater trochanter.|Laterally rotates the hip.|Nerve to obturator internus.|Inferior gluteal artery.',
    'gemellus inferior|Ischial tuberosity → greater trochanter.|Laterally rotates the hip.|Nerve to quadratus femoris.|Inferior gluteal artery.',
    'quadratus femoris|Ischial tuberosity → intertrochanteric crest.|Laterally rotates and stabilises the hip.|Nerve to quadratus femoris (L5–S1).|Medial circumflex femoral artery.',
    'iliacus|Iliac fossa → lesser trochanter (with psoas major as iliopsoas).|Flexes the hip; steadies the trunk on the thigh.|Femoral nerve (L2–L3).|Iliolumbar and deep circumflex iliac arteries.',
    'psoas major|Sides of T12 to L5 vertebrae and discs, and transverse processes → lesser trochanter.|The strongest hip flexor; flexes the trunk on the thigh.|Anterior rami of L1–L3.|Lumbar and iliolumbar arteries.|Psoas abscess from spinal tuberculosis can track down to the thigh.',
    'sartorius|Anterior superior iliac spine → upper medial tibia (pes anserinus).|Flexes, abducts and laterally rotates the hip and flexes the knee (the "tailor" position). The longest muscle in the body.|Femoral nerve (L2–L3).|Femoral artery branches.',
    'rectus femoris|Anterior inferior iliac spine and above the acetabulum → patella and tibial tuberosity via the patellar ligament.|Extends the knee and flexes the hip.|Femoral nerve (L2–L4).|Lateral circumflex femoral artery.',
    'vastus lateralis|Greater trochanter and linea aspera → patella and tibial tuberosity.|Extends the knee.|Femoral nerve (L2–L4).|Lateral circumflex femoral artery.|The largest quadriceps part; a common site for intramuscular injection in infants.',
    'vastus medialis|Intertrochanteric line and linea aspera → patella and tibial tuberosity.|Extends the knee; its lower fibres stop the patella sliding laterally.|Femoral nerve (L2–L4).|Femoral and deep femoral arteries.',
    'vastus intermedius|Front and sides of the femoral shaft → patella and tibial tuberosity.|Extends the knee.|Femoral nerve (L2–L4).|Lateral circumflex femoral artery.',
    'gracilis|Body and inferior ramus of pubis → upper medial tibia (pes anserinus).|Adducts the thigh and flexes the knee.|Obturator nerve (L2–L3).|Medial circumflex femoral artery.|Often used as a muscle flap.',
    'pectineus|Pectineal line of the pubis → pectineal line of the femur.|Adducts and flexes the hip.|Femoral nerve, with a small obturator nerve contribution.|Medial circumflex femoral and obturator arteries.',
    'adductor longus|Body of pubis → middle third of linea aspera.|Adducts the thigh.|Obturator nerve (L2–L4).|Profunda femoris artery.|Groin strains in sport often affect this muscle.',
    'adductor brevis|Body and inferior ramus of pubis → upper linea aspera.|Adducts the thigh.|Obturator nerve (L2–L4).|Profunda femoris and obturator arteries.',
    'adductor magnus|Ischiopubic ramus and ischial tuberosity → linea aspera and adductor tubercle.|Adducts the thigh; the hamstring part extends the hip.|Obturator nerve (adductor part) and tibial part of sciatic nerve (hamstring part).|Profunda femoris and obturator arteries.|Its adductor hiatus passes the femoral vessels into the popliteal fossa.',
    'adductor minimus|Inferior pubic ramus → upper linea aspera.|Adducts and laterally rotates the thigh (the upper part of adductor magnus).|Obturator nerve.|Profunda femoris artery.',
    'biceps femoris|Long head from ischial tuberosity, short head from linea aspera → head of fibula.|Flexes the knee and laterally rotates it; the long head also extends the hip.|Tibial part of sciatic nerve (long head), common fibular part (short head).|Perforating branches of profunda femoris.|One of the hamstrings; its tendon is the guide to the common fibular nerve.',
    'semitendinosus|Ischial tuberosity → upper medial tibia (pes anserinus).|Extends the hip, flexes and medially rotates the knee.|Tibial part of sciatic nerve (L5–S2).|Perforating branches of profunda femoris.',
    'semimembranosus|Ischial tuberosity → posterior medial tibial condyle.|Extends the hip, flexes and medially rotates the knee.|Tibial part of sciatic nerve (L5–S2).|Perforating branches of profunda femoris.',
    // Leg and foot
    'gastrocnemius|Medial and lateral heads from the femoral condyles → calcaneus through the calcaneal tendon.|Plantarflexes the ankle and flexes the knee.|Tibial nerve (S1–S2).|Sural arteries from the popliteal artery.',
    'soleus|Posterior fibula and tibia (soleal line) → calcaneus via the calcaneal tendon.|Plantarflexes the ankle; the "peripheral heart" that pumps blood from the leg veins.|Tibial nerve (S1–S2).|Posterior tibial and fibular arteries.|Deep vein thrombosis commonly starts in the soleal veins.',
    'plantaris|Lateral supracondylar line → calcaneus.|Weak plantarflexor; absent in some people.|Tibial nerve (S1–S2).|Sural arteries.',
    'popliteus|Lateral femoral condyle → posterior tibia above the soleal line.|"Unlocks" the extended knee by rotating the femur laterally on the tibia.|Tibial nerve (L4–S1).|Inferior genicular arteries.',
    'extensor digitorum longus|Lateral tibial condyle and fibula → extensor expansions of toes 2 to 5.|Extends the toes and dorsiflexes the ankle.|Deep fibular nerve (L5–S1).|Anterior tibial artery.',
    'extensor hallucis longus|Middle fibula and interosseous membrane → distal phalanx of the big toe.|Extends the big toe and dorsiflexes the ankle.|Deep fibular nerve (L5–S1).|Anterior tibial artery.',
    'extensor hallucis brevis|Calcaneus → proximal phalanx of the big toe.|Extends the big toe.|Deep fibular nerve.|Dorsalis pedis artery.',
    'flexor digitorum longus|Posterior tibia → distal phalanges of toes 2 to 5.|Flexes the toes and supports the longitudinal arch.|Tibial nerve (S2–S3).|Posterior tibial artery.',
    'flexor hallucis longus|Posterior fibula → distal phalanx of the big toe.|Flexes the big toe; push-off in walking.|Tibial nerve (S2–S3).|Fibular artery.',
    'abductor hallucis|Calcaneus and flexor retinaculum → medial base of big toe proximal phalanx.|Abducts and flexes the big toe.|Medial plantar nerve.|Medial plantar artery.',
    'flexor digitorum brevis|Calcaneus and plantar aponeurosis → middle phalanges of toes 2 to 5.|Flexes the lateral four toes.|Medial plantar nerve.|Medial and lateral plantar arteries.',
    'abductor digiti minimi of foot|Calcaneus → lateral base of the little toe proximal phalanx.|Abducts the little toe.|Lateral plantar nerve.|Lateral plantar artery.',
    'flexor accessorius|Medial and lateral sides of calcaneus → tendon of flexor digitorum longus (quadratus plantae).|Straightens the pull of flexor digitorum longus.|Lateral plantar nerve.|Lateral plantar artery.',
    'lumbrical of foot|Tendons of flexor digitorum longus → extensor expansions of toes 2 to 5.|Flex the metatarsophalangeal and extend the interphalangeal joints.|Medial plantar nerve for the first, lateral plantar nerve for the others.|Plantar arch.',
    'flexor hallucis brevis|Cuboid and lateral cuneiform → both sides of big toe proximal phalanx (with sesamoids).|Flexes the big toe.|Medial plantar nerve.|Medial plantar artery.',
    'adductor hallucis|Oblique head from bases of metatarsals 2 to 4, transverse head from metatarsophalangeal ligaments → lateral base of big toe proximal phalanx.|Adducts the big toe and holds the transverse arch.|Deep branch of lateral plantar nerve.|Plantar arch.',
    'flexor digiti minimi brevis of foot|Base of 5th metatarsal → little toe proximal phalanx.|Flexes the little toe.|Lateral plantar nerve.|Lateral plantar artery.',
    'opponens digiti minimi of foot|Long plantar ligament → 5th metatarsal.|Draws the 5th metatarsal plantarward.|Lateral plantar nerve.|Lateral plantar artery.',
    'plantar interosseous|Medial sides of metatarsals 3 to 5 → proximal phalanges of toes 3 to 5.|Adduct the toes toward the 2nd toe (PAD).|Lateral plantar nerve.|Plantar metatarsal arteries.',
    'tibialis anterior|Lateral tibia and interosseous membrane → medial cuneiform and 1st metatarsal.|Dorsiflexes and inverts the foot.|Deep fibular nerve (L4–L5).|Anterior tibial artery.|Weakness gives foot drop.',
    'tibialis posterior|Interosseous membrane and posterior tibia and fibula → navicular and other tarsals.|Inverts the foot and supports the medial arch.|Tibial nerve (L4–L5).|Posterior tibial and fibular arteries.|Failure of its tendon causes acquired flat foot.',
    'fibularis longus|Upper lateral fibula → medial cuneiform and 1st metatarsal base.|Everts the foot and supports the transverse arch.|Superficial fibular nerve (L5–S1).|Fibular artery.',
    'fibularis brevis|Lower lateral fibula → tuberosity of the 5th metatarsal.|Everts the foot.|Superficial fibular nerve (L5–S1).|Fibular artery.|An inversion injury can avulse its insertion (5th metatarsal base fracture).',
    'fibularis tertius|Lower anterior fibula → dorsum of the 5th metatarsal.|Dorsiflexes and everts the foot.|Deep fibular nerve.|Anterior tibial artery.',
    // Trunk
    'diaphragm|Xiphoid process, lower six costal cartilages and lumbar vertebrae → central tendon.|The main muscle of inspiration: contracts and flattens to enlarge the chest.|Phrenic nerve (C3–C5) for movement; lower intercostal nerves for edge sensation.|Pericardiacophrenic, musculophrenic and inferior phrenic arteries.|Openings: caval (T8), oesophageal (T10), aortic (T12). "C3, 4, 5 keep the diaphragm alive."',
    'external intercostal muscle|Lower border of a rib → upper border of the rib below (fibres run down and forward).|Elevates the ribs in inspiration.|Intercostal nerves (T1–T11).|Posterior and anterior intercostal arteries.',
    'internal intercostal muscle|Lower border of a rib → upper border of the rib below (fibres run down and back).|Depresses the ribs in forced expiration.|Intercostal nerves.|Posterior and anterior intercostal arteries.',
    'innermost intercostal muscle|Inner surface of a rib → rib below.|Acts with the internal intercostals.|Intercostal nerves.|Intercostal arteries.',
    'transversus thoracis|Back of the lower sternum → costal cartilages 2 to 6.|Weakly depresses the costal cartilages.|Intercostal nerves.|Internal thoracic artery.',
    'external oblique|Outer surface of ribs 5 to 12 → linea alba, pubic tubercle and iliac crest.|Compresses the abdomen, flexes and rotates the trunk to the opposite side.|Lower six thoracic nerves and subcostal nerve.|Lower intercostal, subcostal and inferior epigastric arteries.|Its aponeurosis forms the inguinal ligament and external ring.',
    'serratus posterior superior|Ligamentum nuchae and spines of C7 to T3 → ribs 2 to 5.|Elevates the upper ribs.|Intercostal nerves (T2–T5).|Intercostal arteries.',
    'serratus posterior inferior|Spines of T11 to L2 → ribs 9 to 12.|Depresses the lower ribs.|Intercostal nerves (T9–T12).|Intercostal and lumbar arteries.',
    'iliocostalis|Sacrum, iliac crest and ribs → ribs and cervical transverse processes (lateral erector spinae column).|Extends and laterally flexes the vertebral column.|Dorsal rami of spinal nerves.|Posterior intercostal and lumbar arteries.',
    'longissimus|Transverse processes (intermediate erector spinae column) → ribs, transverse processes and mastoid process.|Extends and laterally flexes the vertebral column and head.|Dorsal rami of spinal nerves.|Posterior intercostal and lumbar arteries.',
    'spinalis|Spinous processes (medial erector spinae column) → spinous processes higher up.|Extends the vertebral column.|Dorsal rami of spinal nerves.|Posterior intercostal and lumbar arteries.',
    'semispinalis|Transverse processes → spinous processes 4 to 6 levels above (and the occiput for the head part).|Extends and rotates the head and spine to the opposite side.|Dorsal rami of spinal nerves.|Occipital and vertebral arteries, intercostals.',
    'splenius|Ligamentum nuchae and spines of upper thoracic vertebrae → mastoid process and occiput (capitis) or C1–C3 (cervicis).|Extends and rotates the head and neck to the same side.|Dorsal rami of cervical nerves.|Occipital and transverse cervical arteries.',
    'rotator|Transverse process → lamina or spine of the vertebra above.|Small deep muscles that rotate and steady the vertebrae; rich in position sense.|Dorsal rami of spinal nerves.|Segmental arteries.',
    'interspinalis|Between spinous processes of adjacent vertebrae.|Extends the spine and senses position.|Dorsal rami of spinal nerves.|Segmental arteries.',
    'interspinales|Between spinous processes of adjacent vertebrae.|Extend the spine and sense position.|Dorsal rami of spinal nerves.|Segmental arteries.',
    'intertransversari|Between transverse processes of adjacent vertebrae.|Flex the spine to the same side and steady it.|Dorsal and ventral rami of spinal nerves.|Segmental arteries.',
    'levatores costarum|Transverse processes of C7 to T11 → rib below.|Elevate the ribs.|Dorsal rami of thoracic nerves.|Posterior intercostal arteries.',
    // Neck and head
    'sternocleidomastoid|Manubrium and medial clavicle → mastoid process.|One side turns the face to the opposite side and tilts the head; both flex the neck.|Spinal accessory nerve (CN XI), with C2–C3 for pain.|Occipital and superior thyroid arteries.|Congenital torticollis comes from fibrosis of this muscle.',
    'platysma|Fascia over pectoralis major and deltoid → mandible and skin of the lower face.|Tenses the neck skin and pulls down the corner of the mouth.|Cervical branch of the facial nerve.|Facial and submental arteries.',
    'scalenus anterior|Transverse processes of C3 to C6 → scalene tubercle of the first rib.|Elevates the first rib; flexes the neck.|Anterior rami of C5–C6.|Ascending cervical artery.|The subclavian vein lies in front of it, the subclavian artery and brachial plexus behind it.',
    'scalenus medius|Transverse processes of C2 to C7 → first rib behind the groove for the subclavian artery.|Elevates the first rib; flexes the neck.|Anterior rami of C3–C8.|Ascending cervical artery.',
    'scalenus posterior|Transverse processes of C4 to C6 → second rib.|Elevates the second rib.|Anterior rami of C6–C8.|Ascending cervical artery.',
    'longus colli|Anterior vertebral bodies and transverse processes (C1 to T3).|Flexes the neck.|Anterior rami of C2–C6.|Vertebral and inferior thyroid arteries.',
    'longus capitis|Transverse processes of C3 to C6 → basilar part of occipital bone.|Flexes the head.|Anterior rami of C1–C3.|Ascending pharyngeal and vertebral arteries.',
    'rectus capitis anterior|Lateral mass of atlas → occipital bone.|Flexes the head at the atlanto-occipital joint.|Anterior rami of C1–C2.|Vertebral and ascending pharyngeal arteries.',
    'rectus capitis lateralis|Transverse process of atlas → jugular process of occipital bone.|Bends the head to the same side.|Anterior rami of C1–C2.|Vertebral and occipital arteries.',
    'rectus capitis posterior major|Spine of axis → occipital bone.|Extends and rotates the head; suboccipital muscle.|Suboccipital nerve (C1).|Vertebral and occipital arteries.',
    'rectus capitis posterior minor|Posterior tubercle of atlas → occipital bone.|Extends the head; suboccipital muscle.|Suboccipital nerve (C1).|Vertebral and occipital arteries.',
    'obliquus capitis superior|Transverse process of atlas → occipital bone.|Extends the head and bends it to the same side.|Suboccipital nerve (C1).|Vertebral and occipital arteries.',
    'obliquus capitis inferior|Spine of axis → transverse process of atlas.|Rotates the atlas (turns the head) to the same side.|Suboccipital nerve (C1).|Vertebral and occipital arteries.',
    'digastric|Posterior belly from mastoid notch, anterior belly from the digastric fossa of the mandible → hyoid via an intermediate tendon.|Depresses the mandible and raises the hyoid.|Posterior belly: facial nerve. Anterior belly: nerve to mylohyoid (CN V3).|Facial, occipital and submental arteries.',
    'mylohyoid|Mylohyoid line of the mandible → hyoid and median raphe.|Forms the floor of the mouth; raises the hyoid and tongue.|Nerve to mylohyoid (CN V3).|Submental and inferior alveolar arteries.',
    'geniohyoid|Inferior mental spine → hyoid.|Pulls the hyoid forward and up.|C1 fibres carried by the hypoglossal nerve.|Lingual and sublingual arteries.',
    'stylohyoid|Styloid process → hyoid.|Raises and retracts the hyoid.|Facial nerve.|Facial and occipital arteries.',
    'omohyoid|Upper border of scapula → hyoid (two bellies with an intermediate tendon).|Depresses and steadies the hyoid.|Ansa cervicalis (C1–C3).|Superior and inferior thyroid arteries.',
    'sternohyoid|Manubrium and clavicle → hyoid.|Depresses the hyoid.|Ansa cervicalis (C1–C3).|Superior thyroid artery.',
    'sternothyroid|Manubrium → oblique line of the thyroid cartilage.|Depresses the larynx.|Ansa cervicalis (C2–C3).|Superior thyroid artery.',
    'thyrohyoid|Oblique line of the thyroid cartilage → hyoid.|Depresses the hyoid or raises the larynx.|C1 fibres via the hypoglossal nerve.|Superior thyroid artery.',
    'genioglossus|Superior mental spine → whole length of the tongue.|Protrudes and depresses the tongue.|Hypoglossal nerve (CN XII).|Lingual artery.|On hypoglossal injury the tongue deviates toward the damaged side on protrusion.',
    'hyoglossus|Hyoid → side of the tongue.|Depresses and retracts the tongue.|Hypoglossal nerve (CN XII).|Lingual artery.',
    'levator veli palatini|Petrous temporal bone and auditory tube → soft palate.|Raises the soft palate to seal the nasopharynx when swallowing.|Vagus nerve via the pharyngeal plexus.|Greater palatine and ascending pharyngeal arteries.',
    'tensor veli palatini|Scaphoid fossa and auditory tube → palatine aponeurosis via the hamulus.|Tenses the soft palate and opens the auditory tube.|Nerve to medial pterygoid (CN V3), the only palate muscle not supplied by the vagus.|Greater palatine and ascending pharyngeal arteries.',
    'uvular muscle|Posterior nasal spine → uvula.|Shortens and raises the uvula.|Vagus nerve via the pharyngeal plexus.|Greater palatine artery.',
    // Larynx
    'cricothyroid|Front of the cricoid cartilage → thyroid cartilage.|Tenses the vocal folds (raises pitch).|External laryngeal nerve (from the superior laryngeal branch of the vagus).|Superior laryngeal and cricothyroid arteries.|The only intrinsic laryngeal muscle not supplied by the recurrent laryngeal nerve.',
    'posterior crico-arytenoid|Back of the cricoid → muscular process of the arytenoid.|Abducts the vocal folds: the only muscle that opens the glottis.|Recurrent laryngeal nerve.|Inferior laryngeal artery.|Bilateral paralysis can cause stridor and airway obstruction.',
    'lateral crico-arytenoid|Lateral cricoid → muscular process of the arytenoid.|Adducts the vocal folds.|Recurrent laryngeal nerve.|Inferior laryngeal artery.',
    'thyro-arytenoid|Inner thyroid cartilage → arytenoid cartilage.|Relaxes the vocal folds and narrows the inlet.|Recurrent laryngeal nerve.|Superior and inferior laryngeal arteries.',
    'vocalis|Thyroid cartilage → vocal process of the arytenoid, alongside the vocal ligament.|Fine tuning of vocal fold tension.|Recurrent laryngeal nerve.|Superior and inferior laryngeal arteries.',
    'transverse arytenoid|Between the two arytenoid cartilages.|Closes the back of the glottis (adduction).|Recurrent laryngeal nerve.|Inferior laryngeal artery.',
    'oblique arytenoid|Between the two arytenoid cartilages, crossing obliquely.|Narrows the laryngeal inlet.|Recurrent laryngeal nerve.|Inferior laryngeal artery.',
    'aryepiglotticus|Arytenoid → epiglottis.|Closes the laryngeal inlet in swallowing.|Recurrent laryngeal nerve.|Superior laryngeal artery.',
    // Eye
    'levator palpebrae superioris|Lesser wing of sphenoid → skin and tarsal plate of the upper eyelid.|Raises the upper eyelid.|Oculomotor nerve (CN III); smooth muscle part from sympathetics.|Ophthalmic artery branches.|Oculomotor palsy gives ptosis.',
    'superior rectus|Common tendinous ring → upper sclera.|Elevates the eye (and adducts and intorts it).|Oculomotor nerve (CN III).|Ophthalmic artery.',
    'inferior rectus|Common tendinous ring → lower sclera.|Depresses the eye (and adducts and extorts it).|Oculomotor nerve (CN III).|Ophthalmic and infra-orbital arteries.',
    'medial rectus|Common tendinous ring → medial sclera.|Adducts the eye.|Oculomotor nerve (CN III).|Ophthalmic artery.',
    'lateral rectus|Common tendinous ring → lateral sclera.|Abducts the eye.|Abducent nerve (CN VI).|Lacrimal artery.',
    'superior oblique|Body of sphenoid → sclera through the trochlea.|Depresses an adducted eye and intorts it.|Trochlear nerve (CN IV).|Ophthalmic artery.|The memory aid is LR6 SO4 AO3.',
    'inferior oblique|Floor of the orbit (maxilla) → posterior lateral sclera.|Elevates an adducted eye and extorts it.|Oculomotor nerve (CN III).|Infra-orbital and ophthalmic arteries.',
    // Pelvic floor and perineum
    'coccygeus|Ischial spine → sacrum and coccyx.|Supports the pelvic floor and pulls the coccyx forward.|Nerve to coccygeus (S4–S5).|Inferior gluteal artery.',
    'iliococcygeus|Tendinous arch of levator ani → coccyx and anococcygeal body.|Part of levator ani: supports pelvic organs.|Nerve to levator ani (S4) and pudendal nerve.|Inferior vesical and pudendal arteries.',
    'pubococcygeus|Back of the pubis → anococcygeal body.|Part of levator ani: supports the pelvic organs.|Nerve to levator ani (S4) and pudendal nerve.|Inferior vesical and pudendal arteries.',
    'puborectalis|Pubis → loops behind the anorectal junction.|Pulls the rectum forward to keep faecal continence.|Nerve to levator ani (S4) and pudendal nerve.|Inferior vesical and pudendal arteries.',
    'external anal sphincter|Surrounds the lower anal canal → perineal body and anococcygeal ligament.|Voluntary closure of the anus.|Inferior rectal branch of the pudendal nerve (S2–S4).|Inferior rectal artery.',
    'superficial perineal muscle|Ischial tuberosity → perineal body.|Steadies the perineal body.|Perineal branch of the pudendal nerve.|Internal pudendal artery.',
    // Heart
    'papillary muscle|Wall of the ventricle → chordae tendineae attached to the cusps of the atrioventricular valve.|Contracts to hold the valve cusps closed so they do not prolapse into the atrium during systole.|Intrinsic cardiac conduction (Purkinje fibres).|Coronary arteries.|Papillary muscle rupture after a myocardial infarction causes acute mitral regurgitation.'
  ].map(s => { const p = s.split('|'); return { key: p[0], d: p[1], act: p[2], n: p[3], a: p[4], c: p[5] }; }).sort((x, y) => y.key.length - x.key.length);

  function muscle(name, base) {
    const lower = base.toLowerCase();
    const tail = (lower.match(/(?:part|head|belly) of (.+)$/) || [])[1];
    const hit = (tail && MUSCLE.find(m => at(tail, m.key))) || MUSCLE.find(m => at(lower, m.key));
    if (!hit) return null;
    const note = { n: hit.n, act: hit.act, muscle: true };
    const parts = hit.d.split(' → ');
    if (parts.length > 1) { note.o = cap(parts[0]); note.i = cap(parts.slice(1).join(' → ')); } else { note.o = hit.d; note.ol = 'Attachments'; }
    if (hit.a) note.a = hit.a;
    if (hit.c) note.c = hit.c;
    note.d = lower.replace(/ muscle$/, '') !== hit.key ? `A part or head of ${hit.key}. The origin, insertion and action below are for the whole muscle.` : '';
    return note;
  }

  // ---------- Bones, cartilages, teeth ----------
  const ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12 };
  const ordNum = w => ORD[w.toLowerCase()] || 0;
  const BONE = [
    'atlas|C1: a ring with no body and no spinous process; its lateral masses carry the skull.|Nodding (yes) at the atlanto-occipital joints.|Vertebral artery grooves its posterior arch; C1 spinal nerve emerges above it.|A burst (Jefferson) fracture of the ring follows axial loading.',
    'axis|C2: has the dens (odontoid process), which is the pivot for the atlas.|Rotation of the head (no) at the atlanto-axial joint.|Vertebral artery passes through its foramen transversarium.|A hangman fracture is a bilateral fracture through the pars interarticularis.',
    'clavicle|S-shaped long bone between the sternum and acromion; the only bony link between the upper limb and the trunk.|Ossifies first (membranous) and its medial end last; fuses at about 25 years.|Subclavian vessels and brachial plexus lie behind its middle third.|The commonest fractured bone: usually the junction of the middle and lateral thirds.',
    'scapula|Flat triangular bone on the back of the thorax (ribs 2 to 7) with the spine, acromion, coracoid process and glenoid cavity.|Gives attachment to 17 muscles; the glenoid is shallow, which gives the shoulder its mobility.|Suprascapular notch carries the suprascapular nerve; the spinoglenoid notch links two fossae.|Winging results from long thoracic nerve palsy.',
    'humerus|Long bone of the arm: head, anatomical and surgical necks, deltoid tuberosity, radial groove, capitulum and trochlea.|Radial nerve and deep brachial artery run in the radial groove.|Axillary nerve winds around the surgical neck.|Mid-shaft fracture can injure the radial nerve (wrist drop); surgical neck fracture endangers the axillary nerve.',
    'radius|Lateral forearm bone: head, radial tuberosity, styloid process and ulnar notch.|Rotates around the ulna in pronation and supination; carries most of the load at the wrist.|Radial artery lies on its lower end where the pulse is felt.|Colles fracture: distal radius broken with dorsal displacement after a fall on an outstretched hand.',
    'ulna|Medial forearm bone: olecranon, coronoid process, trochlear notch and styloid process.|Forms the main elbow hinge with the humerus.|Ulnar nerve passes behind the medial epicondyle of the humerus next to it.|Monteggia injury: ulna fracture with radial head dislocation.',
    'scaphoid|Largest bone of the proximal carpal row, on the radial side; forms the floor of the anatomical snuffbox.|Links the proximal and distal carpal rows.|Blood enters from the distal end, so the proximal pole is at risk.|The most commonly fractured carpal bone; avascular necrosis is a known complication.',
    'lunate|Moon-shaped carpal bone in the middle of the proximal row.|Articulates with the radius and the capitate.|Anterior and posterior carpal arches.|The most commonly dislocated carpal bone; it can press on the median nerve.',
    'triquetral|Pyramid-shaped carpal bone on the ulnar side of the proximal row.|Articulates with the pisiform and the hamate.|Anterior and posterior carpal arches.|Second most often fractured carpal bone (dorsal chip fracture).',
    'pisiform|Pea-shaped sesamoid in the tendon of flexor carpi ulnaris.|Gives attachment to the flexor retinaculum and hypothenar muscles.|Anterior carpal arch.|The ulnar nerve and artery pass beside it in Guyon canal.',
    'trapezium|Carpal bone that forms the saddle joint with the 1st metacarpal.|Allows opposition of the thumb.|Radial artery branches.|Osteoarthritis of this joint is very common.',
    'trapezoid|Small wedge-shaped carpal bone supporting the 2nd metacarpal.|Part of the distal carpal row.|Dorsal and palmar carpal arches.|',
    'capitate|The largest carpal bone, in the centre of the wrist; its head sits in the lunate.|Transmits force from the 3rd metacarpal.|Retrograde blood supply, like the scaphoid.|',
    'hamate|Wedge-shaped carpal bone with a hook that gives attachment to the flexor retinaculum.|Forms the lateral wall of Guyon canal with the pisiform.|Ulnar artery branches.|A hook-of-hamate fracture can injure the ulnar nerve.',
    'metacarpal|Long bones of the palm; numbered 1 (thumb) to 5 (little finger).|Each has a base, shaft and head (the knuckle).|Palmar and dorsal metacarpal arteries.|Boxer fracture: neck of the 5th metacarpal.',
    'hip bone|Fusion of ilium, ischium and pubis at the acetabulum; forms the pelvic girdle with the sacrum.|Transmits body weight to the lower limbs.|Obturator, iliolumbar and gluteal arteries.|Pelvic ring fractures can bleed heavily into the pelvis.',
    'sacrum|Five fused vertebrae forming the back of the pelvis; the sacral promontory marks the pelvic inlet.|Four pairs of foramina carry the sacral nerves.|Lateral and median sacral arteries.|Sacralisation or lumbarisation of the L5 and S1 vertebrae is a common variant.',
    'femur|The longest and strongest bone: head, neck, greater and lesser trochanters, linea aspera and condyles.|Carries the body weight from the hip to the knee.|Medial circumflex femoral artery supplies the head, so neck fractures risk avascular necrosis.|Fractured neck of femur is common in older women with osteoporosis.',
    'patella|The largest sesamoid bone, inside the quadriceps tendon.|Increases the leverage of the quadriceps at the knee.|Genicular anastomosis.|Dislocation is usually lateral; the vastus medialis helps to prevent it.',
    'tibia|Medial and weight-bearing bone of the leg: tibial plateau, tuberosity, shin and medial malleolus.|Carries the body weight to the ankle.|Anterior and posterior tibial arteries; nutrient artery enters the posterior surface.|Subcutaneous shin is prone to open fractures.',
    'fibula|Slender lateral leg bone; does not bear weight, but forms the lateral malleolus.|Gives origin to many muscles and forms the ankle mortise.|Fibular artery.|The common fibular nerve winds around its neck and is easy to injure.',
    'calcaneus|Largest tarsal bone, the heel; carries the body weight and gives attachment to the calcaneal tendon.|Sustentaculum tali supports the talus.|Medial and lateral calcaneal arteries.|Fall from a height causes a calcaneal (Lover) fracture.',
    'talus|Tarsal bone with no muscle attached; links the leg and foot at the ankle.|Transmits body weight to the foot.|Blood enters from the neck, so a neck fracture risks avascular necrosis of the body.|',
    'navicular|Boat-shaped tarsal bone on the medial side of the foot.|Keystone of the medial longitudinal arch.|Dorsalis pedis and medial plantar arteries.|Stress fractures are common in athletes.',
    'cuboid|Lateral tarsal bone that articulates with the calcaneus and the 4th and 5th metatarsals.|Groove for the tendon of fibularis longus.|Lateral plantar artery.|',
    'cuneiform|Three wedge-shaped tarsal bones (medial, intermediate, lateral) in front of the navicular.|Build the transverse arch of the foot.|Dorsalis pedis artery.|',
    'metatarsal|Five long bones of the foot, numbered 1 (big toe) to 5 (little toe).|Form the ball of the foot with the heads of the metatarsals.|Dorsal and plantar metatarsal arteries.|March fracture: stress fracture of a metatarsal shaft, usually the 2nd.',
    'sesamoid bone of foot|Small bones in the tendon of flexor hallucis brevis under the head of the 1st metatarsal.|Protect the tendon and spread the load at the ball of the foot.|Medial plantar artery.|Can be fractured or inflamed (sesamoiditis).',
    'phalanx|Finger and toe bones: proximal, middle and distal in fingers 2 to 5 and toes 2 to 5; only proximal and distal in the thumb and big toe.|Fourteen in each hand and each foot.|Digital arteries.|Mallet finger: tendon avulsion from the distal phalanx.',
    'sternum|Flat bone in the front of the chest made of the manubrium, body and xiphoid process.|The sternal angle (manubriosternal joint) at the 2nd costal cartilage marks T4/T5.|Internal thoracic and intercostal arteries.|Red bone marrow here is used for marrow biopsy.',
    'manubrium|Upper part of the sternum with the jugular notch; joins the clavicles and the first two ribs.|The sternal angle at its lower end marks the level of T4/T5.|Internal thoracic artery.|',
    'body of sternum|Middle and longest part of the sternum; joins costal cartilages 2 to 7.|Protects the heart and great vessels.|Internal thoracic artery.|',
    'xiphoid process|Smallest and variable part of the sternum; cartilage in youth, ossifies with age.|Gives attachment to the diaphragm and linea alba.|Internal thoracic artery.|Taking care with chest compressions avoids breaking it.',
    'costal cartilage|Hyaline cartilage that joins the ribs to the sternum.|Gives the thoracic cage its flexibility.|Internal thoracic and intercostal arteries.|Costochondritis (Tietze syndrome) causes chest pain.',
    'frontal bone|Forms the forehead, roof of the orbit and anterior cranial fossa.|Contains the frontal sinuses.|Supra-orbital and supratrochlear arteries.|',
    'parietal bone|Large paired flat bone forming the roof and sides of the skull.|Meets at the sagittal suture; the anterior fontanelle closes at about 18 months.|Middle meningeal artery grooves its inner surface.|Pterion, where it meets the temporal and sphenoid bones, covers the middle meningeal artery: a fracture causes extradural haematoma.',
    'occipital bone|Forms the back and base of the skull with the foramen magnum.|Occipital condyles articulate with the atlas.|Occipital and vertebral arteries.|Foramen magnum carries the brainstem and vertebral arteries.',
    'temporal bone|Forms the side and base of the skull; houses the ear, with the mastoid, styloid and zygomatic processes.|Contains the inner and middle ear and the facial canal.|Middle meningeal and posterior auricular arteries.|Fracture of the petrous part can damage the facial nerve.',
    'sphenoid bone|Central bat-shaped bone of the skull base; contains the sella turcica for the pituitary gland.|Links the cranial bones together.|Maxillary and middle meningeal arteries.|Pituitary tumours are approached through the sphenoid sinus.',
    'ethmoid|Light bone between the orbits with the cribriform plate and ethmoidal air cells.|Forms part of the nasal septum and the medial orbit wall.|Anterior and posterior ethmoidal arteries.|Cribriform plate fracture can cause CSF rhinorrhoea and loss of smell.',
    'nasal bone|Small paired bones forming the bridge of the nose.|Support the nasal cartilages.|Dorsal nasal and angular arteries.|The most commonly fractured facial bone.',
    'maxilla|Upper jaw: holds the upper teeth, forms the floor of the orbit and the maxillary sinus.|Forms most of the hard palate with the palatine bone.|Maxillary and infra-orbital arteries.|Le Fort fractures involve the maxilla.',
    'zygomatic bone|Cheekbone; forms the lateral orbit and zygomatic arch.|Gives attachment to masseter.|Zygomatico-orbital and transverse facial arteries.|Tripod fracture is a common facial injury.',
    'mandible|The lower jaw: body, ramus, coronoid and condylar processes; the only mobile bone of the skull.|Holds the lower teeth and articulates at the temporomandibular joint.|Inferior alveolar artery enters the mandibular foramen.|Fractures are often double (body and the opposite angle or condyle).',
    'palatine bone|L-shaped bone behind the maxilla, forming the back of the hard palate.|Adds to the nasal cavity and the orbit.|Greater and lesser palatine arteries.|',
    'vomer|Thin bone forming the lower back part of the nasal septum.|Divides the nasal cavity with the perpendicular plate of the ethmoid.|Sphenopalatine arteries.|A deviated septum can narrow the airway.',
    'hyoid bone|U-shaped bone in the neck, not joined to any other bone.|Anchors the tongue and larynx; attaches the suprahyoid and infrahyoid muscles.|Lingual and superior thyroid arteries.|A fractured hyoid suggests strangulation.',
    'thyroid cartilage|Largest laryngeal cartilage; the laryngeal prominence is the Adam apple.|Protects the vocal folds.|Superior thyroid artery.|',
    'cricoid cartilage|Complete ring of cartilage at the lower larynx, at C6.|Anchors the other laryngeal cartilages.|Cricothyroid branch of the superior thyroid artery.|The only complete ring in the airway.',
    'arytenoid cartilage|Paired pyramid-shaped cartilages on the back of the cricoid.|Their movement opens, closes and tenses the vocal folds.|Superior and inferior laryngeal arteries.|',
    'corniculate cartilage|Small cartilage on the tip of each arytenoid.|Support the aryepiglottic folds.|Laryngeal arteries.|',
    'cuneiform cartilage|Small rod-shaped cartilage in the aryepiglottic folds.|Stiffens the fold.|Laryngeal arteries.|',
    'major alar cartilage|Cartilage of the nostril wing.|Shapes the tip of the nose.|Facial artery branches.|',
    'tooth|Teeth of the secondary (permanent) set: incisors cut, canines tear, premolars and molars grind.|Adults have 32 teeth: 2 incisors, 1 canine, 2 premolars and 3 molars per quadrant.|Upper: posterior and anterior superior alveolar arteries; lower: inferior alveolar artery.|Dental pain is carried by the maxillary and mandibular divisions of the trigeminal nerve.',
    'gingiva|The gum: mucous membrane that covers the alveolar processes and surrounds the necks of the teeth.|Seals the tooth socket.|Alveolar arteries.|Gingivitis is the earliest stage of gum disease.',
    'intervertebral disk|Fibrocartilage cushion between vertebral bodies: nucleus pulposus inside an annulus fibrosus.|Absorbs shock and allows movement; makes up about a quarter of the spine length.|Avascular in the adult, fed by diffusion; outer annulus gets sinuvertebral nerves.|Herniation usually goes posterolaterally and can press on the nerve root below the disc.',
    'iliotibial tract|Thickened band of fascia lata from the iliac crest to the lateral tibial condyle.|Steadies the knee in standing; receives the gluteus maximus and tensor fasciae latae.|Lateral circumflex femoral and gluteal arteries.|Iliotibial band friction syndrome is a common runner injury.'
  ].map(s => { const p = s.split('|'); return { key: p[0], d: p[1], k: p[2], a: p[3], c: p[4] }; }).sort((x, y) => y.key.length - x.key.length);

  function bone(name, base) {
    const lower = base.toLowerCase();
    const num = ordNum(base.split(' ')[0]);
    let m;
    if (/vertebra$/.test(lower) && !/disk/.test(lower)) {
      const r = /cervical/.test(lower) ? ['cervical', 'Small body, foramen transversarium and a bifid spinous process (C3–C6).', 'Vertebral artery passes through the foramina transversaria of C1–C6.', 'Most mobile part of the spine; C7 is the vertebra prominens. Whiplash and facet dislocation occur here.']
        : /thoracic/.test(lower) ? ['thoracic', 'Heart-shaped body with costal facets for the ribs and a long downward-sloping spinous process.', 'Posterior intercostal arteries.', 'Limited movement because of the ribs; wedge compression fractures are common in osteoporosis.']
        : ['lumbar', 'Large kidney-shaped body, thick transverse processes and a short blunt spinous process; no costal facets or foramen transversarium.', 'Lumbar arteries.', 'Lumbar puncture is done between L3 and L4 or L4 and L5 below the end of the spinal cord; L5 is prone to spondylolisthesis.'];
      return { d: `${cap(name)}: a ${r[0]} vertebra. ${r[1]}`, a: r[2], k: num ? `Vertebra number ${num} of the ${r[0]} region.` : '', c: r[3] };
    }
    if (/rib$/.test(lower)) {
      const kind = num <= 7 ? 'a true (vertebrosternal) rib joined directly to the sternum by its own costal cartilage' : num <= 10 ? 'a false (vertebrochondral) rib: its cartilage joins the cartilage above' : 'a floating (vertebral) rib with no anterior attachment';
      const extra = num === 1 ? ' The shortest, broadest and most curved rib; the subclavian vein and artery cross it.' : num === 2 ? ' Its costal cartilage meets the sternal angle.' : num === 12 ? ' Related to the lower pleura and kidney.' : '';
      return { d: `${cap(name)}: ${kind}.${extra}`, a: 'Posterior and anterior intercostal arteries.', n: 'Intercostal nerves (the neurovascular bundle runs under the rib).', k: 'Typical ribs have a head, neck, tubercle and angle; each rib moves in a pump-handle or bucket-handle way during breathing.', c: 'Ribs 4 to 9 are the most often fractured; fracture of ribs 1 to 3 suggests high-energy trauma. Chest drains go above the lower rib to avoid the bundle.' };
    }
    m = BONE.find(b => at(lower, b.key));
    if (!m) return null;
    const out = { d: m.d, k: m.k, a: m.a };
    if (m.c) out.c = m.c;
    const side = base.match(/\b(upper|lower)\b/i);
    if (m.key === 'tooth' && side) out.d = `${cap(name.replace(/ secondary/, ''))}. ${m.d}`;
    else if (/metacarpal|metatarsal|phalanx|costal cartilage/.test(m.key)) out.d = `${cap(name)}. ${m.d}`;
    return out;
  }

  // ---------- Nervous system, brain, eye ----------
  const NERVE = [
    'cerebellum|The "little brain" behind the pons and medulla, under the tentorium cerebelli.|Coordinates movement, posture and balance; it does not start movement.|Superior cerebellar, AICA and PICA arteries.|Cerebellar lesions cause ataxia, intention tremor and dysdiadochokinesia on the same side as the lesion.',
    'corpus callosum|The great band of white matter linking the two cerebral hemispheres.|Lets the hemispheres share information.|Pericallosal artery from the anterior cerebral artery.|Section (split brain) disconnects the hemispheres.',
    'thalamus|Large grey-matter mass on each side of the third ventricle.|The relay station for sensory input (except smell) to the cortex.|Thalamoperforating and thalamogeniculate arteries from the posterior cerebral artery.|Thalamic infarct causes contralateral sensory loss and pain.',
    'hypothalamus|Small region below the thalamus forming the floor of the third ventricle.|Controls temperature, hunger, thirst, sleep, and the pituitary gland.|Branches of the circle of Willis.|Damage causes diabetes insipidus or disturbed temperature control.',
    'hippocampus|Seahorse-shaped structure in the medial temporal lobe, part of the limbic system.|Forms new long-term memories.|Posterior cerebral and anterior choroidal arteries.|Early target in Alzheimer disease; also a seizure focus in temporal lobe epilepsy.',
    'amygdala|Almond-shaped nucleus in the temporal lobe next to the hippocampus.|Processes fear and emotional responses.|Anterior choroidal and middle cerebral arteries.|',
    'caudate nucleus|C-shaped basal ganglion beside the lateral ventricle.|Takes part in planning and controlling movement.|Medial lenticulostriate arteries and the recurrent artery of Heubner.|Atrophy occurs in Huntington disease.',
    'putamen|Lateral part of the lentiform nucleus (basal ganglia).|Helps control movement.|Lateral lenticulostriate arteries from the middle cerebral artery.|Loss of dopamine input is central to Parkinson disease.',
    'globus pallidus|Medial part of the lentiform nucleus.|Output of the basal ganglia: sets the brake on movement.|Lenticulostriate arteries and the anterior choroidal artery.|Deep brain stimulation here can treat tremor and dystonia.',
    'insula|Lobe of cortex buried in the lateral sulcus.|Taste, visceral sensation and emotion.|Middle cerebral artery.|',
    'internal capsule|Band of white matter between the thalamus and the lentiform nucleus.|Carries almost all the fibres to and from the cortex.|Lenticulostriate arteries and anterior choroidal artery.|A small lacunar stroke here can cause dense contralateral hemiplegia.',
    'fornix|Arched white-matter tract from the hippocampus to the mammillary body.|Part of the limbic circuit for memory.|Anterior communicating and choroidal arteries.|',
    'precentral gyrus|Primary motor cortex, in front of the central sulcus.|Starts voluntary movement of the opposite side, arranged as a homunculus.|Middle cerebral artery (face and arm), anterior cerebral artery (leg).|A stroke gives contralateral weakness.',
    'postcentral gyrus|Primary somatosensory cortex, behind the central sulcus.|Receives touch, pain and position sense from the opposite side.|Middle cerebral artery (face and arm), anterior cerebral artery (leg).|',
    'angular gyrus|In the inferior parietal lobe, at the back of the lateral sulcus.|Reading, writing and number processing.|Middle cerebral artery.|Dominant side lesion can cause Gerstmann syndrome (alexia, agraphia, acalculia).',
    'supramarginal gyrus|Inferior parietal lobe, around the end of the lateral sulcus.|Language and sensory processing.|Middle cerebral artery.|',
    'superior parietal lobule|Upper part of the parietal lobe.|Spatial awareness and body position.|Middle and anterior cerebral arteries.|',
    'inferior frontal gyrus|Includes Broca area on the dominant side (pars triangularis and opercularis).|Produces speech.|Middle cerebral artery.|Broca aphasia: halting speech with understanding preserved.',
    'middle frontal gyrus|Middle part of the lateral frontal lobe.|Planning and attention; contains the frontal eye field.|Middle cerebral artery.|',
    'superior frontal gyrus|Upper part of the frontal lobe.|Planning and self-awareness; contains the supplementary motor area.|Anterior cerebral artery.|',
    'superior temporal gyrus|Upper gyrus of the temporal lobe; the posterior part holds Wernicke area on the dominant side.|Hearing and understanding of speech.|Middle cerebral artery.|Wernicke aphasia: fluent speech with poor understanding.',
    'middle temporal gyrus|Middle gyrus of the temporal lobe.|Word meaning and recognising faces.|Middle cerebral artery.|',
    'inferior temporal gyrus|Lower gyrus of the temporal lobe.|Visual recognition of objects.|Posterior cerebral artery.|',
    'fusiform gyrus|Under the temporal and occipital lobes.|Recognises faces and words.|Posterior cerebral artery.|Damage causes prosopagnosia (face blindness).',
    'parahippocampal gyrus|Cortex next to the hippocampus on the medial temporal lobe.|Memory and spatial processing.|Posterior cerebral artery.|',
    'cingulate gyrus|Curved gyrus above the corpus callosum.|Emotion, pain and attention (limbic system).|Pericallosal and callosomarginal arteries.|',
    'orbital gyrus|Lower surface of the frontal lobe over the orbit.|Decision making and emotion.|Orbitofrontal branches of the anterior and middle cerebral arteries.|',
    'occipital lobe|The back of the cerebrum; contains the primary visual cortex around the calcarine sulcus.|Processes vision.|Posterior cerebral artery.|Posterior cerebral artery stroke gives contralateral homonymous hemianopia with macular sparing.',
    'white matter of cerebral hemisphere|Myelinated fibre tracts under the cortex.|Link areas of the cortex and carry signals to and from the brainstem.|Branches of the cerebral arteries.|Damage appears in multiple sclerosis.',
    'medulla oblongata|The lowest part of the brainstem, continuous with the spinal cord.|Houses the centres for breathing, heart rate and blood pressure; origin of CN IX to XII (IX–XII).|Vertebral, anterior spinal and PICA arteries.|Lateral medullary (Wallenberg) syndrome follows PICA occlusion.',
    'pons|Brainstem bulge between the midbrain and medulla.|Relays between the cortex and cerebellum; origin of CN V to VIII (V–VIII) at its border.|Basilar artery.|Locked-in syndrome occurs with a basilar pontine infarct.',
    'midbrain|The top of the brainstem; has the tectum (colliculi), tegmentum and cerebral peduncles.|Visual and auditory reflexes, eye movements; origin of CN III and IV.|Posterior cerebral and superior cerebellar arteries.|Parkinson disease involves the substantia nigra here.',
    'peduncle of midbrain|The cerebral peduncle: carries the descending corticospinal fibres.|Joins the forebrain and the pons.|Posterior communicating, posterior cerebral arteries.|',
    'superior colliculus|Upper pair of midbrain bumps.|Visual reflexes and eye movement.|Posterior cerebral artery.|',
    'inferior colliculus|Lower pair of midbrain bumps.|Relay for hearing.|Superior cerebellar artery.|',
    'brachium of superior colliculus|Fibre band from the superior colliculus to the lateral geniculate body.|Carries visual reflex fibres.|Posterior cerebral artery.|',
    'brachium of inferior colliculus|Fibre band from the inferior colliculus to the medial geniculate body.|Carries auditory fibres.|Posterior cerebral artery.|',
    'lateral geniculate body|A thalamic nucleus that receives the optic tract.|Relays vision to the occipital cortex.|Anterior choroidal and thalamogeniculate arteries.|',
    'medial geniculate body|A thalamic nucleus on the underside of the thalamus.|Relays hearing to the auditory cortex.|Thalamogeniculate and posterior choroidal arteries.|',
    'optic chiasm|The X-shaped crossing of the optic nerves above the pituitary.|Nasal retinal fibres cross here.|Branches of the anterior cerebral and superior hypophysial arteries.|A pituitary tumour presses on the chiasm and causes bitemporal hemianopia.',
    'optic tract|Fibres behind the optic chiasm that wind round the cerebral peduncle to the lateral geniculate body.|Carry the opposite visual field.|Anterior choroidal artery.|A lesion gives contralateral homonymous hemianopia.',
    'optic nerve|Cranial nerve II: leaves the eye through the optic canal.|Carries vision from the retina.|Central retinal artery, a branch of the ophthalmic artery.|Optic neuritis is common in multiple sclerosis; papilloedema shows raised intracranial pressure.',
    'oculomotor nerve|Cranial nerve III: emerges from the midbrain.|Supplies four extra-ocular muscles and levator palpebrae; parasympathetic fibres to the pupil.|Posterior communicating and posterior cerebral arteries.|Palsy gives a down-and-out eye, ptosis and a dilated pupil.',
    'trochlear nerve|Cranial nerve IV: the thinnest nerve and the only one to emerge from the back of the brainstem.|Supplies superior oblique.|Superior cerebellar artery.|Palsy causes vertical double vision, worse when looking down.',
    'ophthalmic nerve|CN V1: the first division of the trigeminal nerve.|Sensation of the forehead, scalp, upper eyelid, cornea and nose tip.|Ophthalmic artery branches.|Herpes zoster ophthalmicus involves this nerve.',
    'nasociliary nerve|Branch of the ophthalmic nerve in the orbit.|Sensation of the eyeball and the nose, via the ciliary and ethmoidal nerves.|Ophthalmic artery.|Hutchinson sign: a nasal-tip rash warns that the eye is involved in shingles.',
    'frontal nerve|Branch of the ophthalmic nerve running under the orbital roof.|Divides into the supra-orbital and supratrochlear nerves.|Ophthalmic artery.|',
    'supra-orbital nerve|Branch of the frontal nerve through the supra-orbital notch.|Sensation of the forehead and scalp up to the vertex.|Supra-orbital artery.|',
    'supratrochlear nerve|Branch of the frontal nerve.|Sensation of the medial upper eyelid and the lower forehead.|Supratrochlear artery.|',
    'lacrimal nerve|Branch of the ophthalmic nerve.|Sensation of the lacrimal gland and the lateral upper eyelid; carries secretomotor fibres to the gland.|Lacrimal artery.|',
    'infratrochlear nerve|Terminal branch of the nasociliary nerve.|Sensation of the medial eyelids, the lacrimal sac and the side of the nose.|Ophthalmic artery branches.|',
    'anterior ethmoidal nerve|Branch of the nasociliary nerve through the anterior ethmoidal canal.|Sensation of the anterior nasal cavity and the nose tip (external nasal branch).|Anterior ethmoidal artery.|',
    'posterior ethmoidal nerve|Branch of the nasociliary nerve.|Sensation of the ethmoidal and sphenoidal air sinuses.|Posterior ethmoidal artery.|',
    'long ciliary nerve|Branch of the nasociliary nerve.|Sensation of the cornea, with sympathetic fibres that dilate the pupil.|Ophthalmic artery.|',
    'short ciliary nerve|Nerves from the ciliary ganglion to the eyeball.|Carry parasympathetic fibres to the ciliary muscle and sphincter pupillae.|Short posterior ciliary arteries.|',
    'ciliary ganglion|Parasympathetic ganglion in the orbit, behind the eye.|Relay for the pupillary constriction and accommodation pathways.|Ophthalmic artery.|',
    'communicating branch of nasociliary|Sensory root from the nasociliary nerve to the ciliary ganglion.|Passes eye sensation through the ganglion without synapsing.|Ophthalmic artery.|',
    'inferior branch of oculomotor|Division of CN III supplying inferior rectus, medial rectus and inferior oblique.|Carries the parasympathetic root to the ciliary ganglion.|Ophthalmic artery.|',
    'superior branch of oculomotor|Division of CN III supplying superior rectus and levator palpebrae superioris.|Raises the eye and eyelid.|Ophthalmic artery.|',
    'tentorium cerebelli|Fold of dura mater between the cerebrum and the cerebellum.|Supports the occipital lobes and covers the posterior fossa.|Meningeal branches of the internal carotid and occipital arteries.|Raised pressure above the tentorium can push the uncus through its notch (uncal herniation).',
    'mammillary body|Small round bulge on the underside of the hypothalamus.|Part of the Papez circuit for memory.|Posterior communicating artery.|Damage occurs in Wernicke-Korsakoff syndrome.',
    'tuber cinereum|Grey area of the hypothalamic floor between the mammillary bodies and the optic chiasm.|Continues into the infundibulum.|Branches of the circle of Willis.|',
    'habenula|Small nucleus at the back of the thalamus beside the pineal gland.|Part of the pathway from the limbic system to the midbrain.|Posterior choroidal arteries.|',
    'stria medullaris|Fibre band on the medial thalamic surface.|Carries input to the habenula.|Posterior choroidal arteries.|',
    'stria terminalis|Fibre band that links the amygdala with the hypothalamus.|Part of the limbic system.|Choroidal arteries.|',
    'anterior commissure|White-matter band that links the temporal lobes in front of the fornix.|Smell and emotion pathways.|Anterior cerebral arteries.|',
    'posterior commissure|White-matter band above the cerebral aqueduct.|Pupillary light reflex.|Posterior cerebral artery.|',
    'commissure of fornix|The hippocampal commissure that links the two crura of the fornix.|Joins the hippocampi.|Choroidal arteries.|',
    'septum of telencephalon|Septum pellucidum and septal area between the lateral ventricles.|Part of the limbic system.|Anterior cerebral arteries.|',
    'lamina terminalis|Thin plate at the front of the third ventricle.|Marks the closed anterior end of the neural tube.|Anterior communicating artery.|',
    'interpeduncular fossa|Hollow between the cerebral peduncles at the midbrain.|Oculomotor nerve emerges here.|Posterior communicating artery.|',
    'cerebral aqueduct|Narrow channel in the midbrain linking the third and fourth ventricles.|Carries cerebrospinal fluid.|Posterior cerebral artery.|Stenosis causes obstructive hydrocephalus.',
    'central canal of spinal cord|Small channel in the spinal cord continuous with the fourth ventricle.|Carries a little CSF.|Anterior spinal artery.|Syringomyelia is a cavity that develops around it.'
  ].map(s => { const p = s.split('|'); return { key: p[0], d: p[1], k: p[2], a: p[3], c: p[4] }; }).sort((x, y) => y.key.length - x.key.length);
  function nerve(name, base) {
    const lower = base.toLowerCase();
    const m = NERVE.find(b => at(lower, b.key));
    if (!m) return null;
    const o = { d: m.d, k: m.k, a: m.a };
    if (m.c) o.c = m.c;
    if (/^(anterior|posterior) part of/.test(lower)) o.d = `${cap(name)}. ${m.d}`;
    return o;
  }

  // ---------- Other organs and structures ----------
  const ORGAN = [
    'esophagus|Muscular tube from the pharynx (C6) to the stomach (T11), about 25 cm long.|Carries food by peristalsis.|Inferior thyroid, bronchial, oesophageal arteries and left gastric artery.|Oesophageal varices form at the portosystemic anastomosis in portal hypertension.',
    'duodenum|C-shaped first part of the small intestine, about 25 cm, wrapped round the pancreatic head.|Receives bile and pancreatic juice at the major duodenal papilla.|Gastroduodenal and superior mesenteric arteries.|Posterior duodenal ulcers can erode the gastroduodenal artery.',
    'jejunum|Upper two-fifths of the free small intestine, in the left upper abdomen.|Main site of nutrient absorption; has tall plicae circulares.|Superior mesenteric artery (jejunal branches).|',
    'ileum|Lower three-fifths of the free small intestine, in the right lower abdomen.|Absorbs vitamin B12 and bile salts; has Peyer patches.|Superior mesenteric artery (ileal branches, ileocolic).|Meckel diverticulum lies about 60 cm from the ileocaecal valve.',
    'ileocecal junction|Where the ileum opens into the caecum, guarded by the ileocaecal valve.|Stops reflux from the colon to the ileum.|Ileocolic artery.|',
    'appendix|Narrow blind tube on the caecum; its base lies at McBurney point.|Contains lymphoid tissue.|Appendicular artery (end artery) from the ileocolic.|Appendicitis begins as periumbilical pain that shifts to the right iliac fossa.',
    'ascending colon|Retroperitoneal part of the colon on the right side, from the caecum to the hepatic flexure.|Absorbs water and salts.|Ileocolic and right colic arteries.|',
    'transverse colon|Intraperitoneal colon between the hepatic and splenic flexures.|Absorbs water; slung on the transverse mesocolon.|Middle colic artery (SMA) and left colic artery (IMA).|',
    'descending colon|Retroperitoneal part of the colon on the left side down to the sigmoid.|Stores faeces.|Left colic artery from the inferior mesenteric artery.|',
    'rectum|Lower end of the large intestine in the pelvis, in front of the sacrum.|Stores faeces before defaecation.|Superior rectal artery from the IMA and middle and inferior rectal arteries.|Rectal examination can feel the prostate or cervix.',
    'taenia|One of three bands of longitudinal muscle on the colon (libera, omentalis, mesocolica).|Gather the colon into haustra.|Colic arteries.|',
    'mesentery of small intestine|Fan-shaped peritoneal fold that suspends the jejunum and ileum.|Carries vessels, nerves and lymphatics; root runs from the duodenojejunal flexure to the right iliac fossa.|Superior mesenteric artery.|Volvulus is a twist around the root of the mesentery.',
    'mesoappendix|Triangular fold of peritoneum holding the appendix.|Carries the appendicular artery.|Appendicular artery.|',
    'transverse mesocolon|Peritoneal fold that suspends the transverse colon.|Its root divides the peritoneal cavity into supra- and infra-colic compartments.|Middle colic artery.|',
    'gallbladder|Pear-shaped sac under the liver; fundus at the 9th costal cartilage.|Stores and concentrates bile.|Cystic artery from the right hepatic artery.|Gallstones cause biliary colic; Murphy sign tests for cholecystitis.',
    'cystic duct|Joins the gallbladder to the common hepatic duct to form the bile duct.|Carries bile in both directions.|Cystic artery.|Calot triangle (cystic duct, common hepatic duct, liver) is the surgical landmark.',
    'common hepatic duct|Formed by the right and left hepatic ducts.|Carries bile from the liver.|Cystic and hepatic artery branches.|',
    'hepatic duct|Large duct that drains bile from one half of the liver.|Joins to form the common hepatic duct.|Hepatic artery branches.|',
    'biliary tree|Small bile ducts that collect bile from the liver segments.|Drain into the right and left hepatic ducts.|Hepatic artery branches.|Primary sclerosing cholangitis affects these ducts.',
    'pancreatic duct|Main duct of the pancreas that joins the bile duct at the hepatopancreatic ampulla.|Carries pancreatic juice to the duodenum.|Pancreatic arteries.|Gallstones in the ampulla can cause pancreatitis.',
    'pancreas|Retroperitoneal gland across L1–L2 with a head, neck, body and tail.|Exocrine digestive enzymes and endocrine insulin and glucagon from the islets.|Splenic and pancreaticoduodenal arteries.|Carcinoma of the head causes painless jaundice.',
    'parenchyma of pancreas|The functional tissue of the pancreas.|Acini make enzymes and islets make hormones.|Pancreatic arteries.|',
    'sublingual gland|Smallest of the main salivary glands, under the tongue.|Mucous saliva through the ducts of Rivinus.|Sublingual and submental arteries.|Ranula is a cyst of this gland.',
    'submandibular gland|Salivary gland below the mandible.|Makes about 70% of saliva at rest; Wharton duct opens beside the frenulum.|Facial and lingual arteries.|Stones commonly block Wharton duct.',
    'tongue|Muscular organ in the floor of the mouth.|Taste, speech, chewing and swallowing.|Lingual artery.|Hypoglossal palsy deviates the tongue to the same side.',
    'trachea|Windpipe, about 10–12 cm, from C6 to the carina at T4/T5 with C-shaped cartilage rings.|Carries air to the main bronchi.|Inferior thyroid and bronchial arteries.|Foreign bodies tend to go to the right main bronchus.',
    'main bronchus|Primary bronchus from the carina to each lung hilum.|Right is wider, shorter and more vertical than the left.|Bronchial arteries.|Inhaled objects go more often into the right.',
    'bronchial tree|Segmental bronchi: each supplies a bronchopulmonary segment of the lung.|Ten on the right, eight to ten on the left.|Bronchial arteries.|A segment can be removed on its own because of its own bronchus and artery.',
    'epiglottis|Leaf-shaped elastic cartilage behind the tongue root.|Folds back over the laryngeal inlet while swallowing.|Superior laryngeal artery.|Epiglottitis is an airway emergency.',
    'inferior nasal concha|Curved bone on the side wall of the nose, below the middle concha.|Warms and humidifies air.|Sphenopalatine artery.|',
    'nasal cartilage|Hyaline cartilage that shapes the nose.|Supports the external nose.|Facial artery branches.|',
    'pharyngeal constrictor|Overlapping muscles of the pharynx wall.|Squeeze food into the oesophagus.|Pharyngeal plexus (vagus, CN X) and the pharyngeal branches of the ascending pharyngeal artery.|',
    'palatopharyngeus|Muscle of the palatopharyngeal arch.|Elevates the pharynx and closes the nasopharynx.|Pharyngeal plexus (vagus).|Ascending pharyngeal artery.|',
    'salpingopharyngeus|Slip of muscle from the auditory tube to the pharynx.|Elevates the pharynx.|Pharyngeal plexus (vagus).|Ascending pharyngeal artery.|',
    'stylopharyngeus|From the styloid process to the pharynx.|Elevates the pharynx; the only muscle supplied by the glossopharyngeal nerve (CN IX).|Glossopharyngeal nerve.|Ascending pharyngeal artery.|',
    'kidney|Bean-shaped retroperitoneal organ at T12–L3; the right is lower because of the liver.|Filters blood, makes urine and regulates fluid and blood pressure.|Renal artery (segmental branches).|Stones may lodge at the pelviureteric junction, pelvic brim or the vesicoureteric junction.',
    'ureter|Muscular tube, about 25 cm, from the renal pelvis to the bladder.|Carries urine by peristalsis.|Renal, gonadal and vesical arteries.|Passes under the uterine artery or ductus deferens ("water under the bridge").',
    'urethra|Tube that carries urine out of the bladder.|Male urethra is about 20 cm and also carries semen; female is about 4 cm.|Inferior vesical and internal pudendal arteries.|Shorter female urethra makes urinary tract infection more common.',
    'urinary bladder|Muscular reservoir in the pelvis behind the pubic symphysis.|Stores urine; holds about 500 mL.|Superior and inferior vesical arteries.|Suprapubic catheters can pass through the anterior abdominal wall when it is distended.',
    'prostate|Chestnut-sized gland below the bladder, round the urethra.|Adds fluid to semen.|Inferior vesical and middle rectal arteries.|Benign hyperplasia affects the central zone and cancer the peripheral zone, which can be felt on rectal examination.',
    'seminal vesicle|Paired gland behind the bladder.|Makes about 60% of semen volume.|Inferior vesical and middle rectal arteries.|',
    'deferent duct|Ductus deferens: tube from the epididymis to the ejaculatory duct.|Carries sperm during ejaculation.|Artery to the ductus deferens.|Cut in a vasectomy.',
    'epididymis|Coiled tube on the back of the testis.|Stores and matures sperm.|Testicular artery.|Epididymitis causes a painful scrotum.',
    'testis|Male gonad in the scrotum.|Makes sperm and testosterone.|Testicular artery from the abdominal aorta; drained by the pampiniform plexus.|Torsion is a surgical emergency; the left testis hangs lower.',
    'corpus cavernosum|One of two erectile columns on the dorsum of the penis.|Fills with blood to cause erection.|Deep artery of the penis.|',
    'corpus spongiosum|Erectile column around the urethra.|Keeps the urethra open during erection.|Artery of the bulb and the urethral artery.|',
    'glans penis|Expanded tip of the corpus spongiosum.|Sensory end of the penis.|Dorsal artery of the penis.|',
    'adrenal gland|Suprarenal gland on top of the kidney: cortex and medulla.|Cortex makes cortisol, aldosterone and androgens; the medulla makes adrenaline.|Superior, middle and inferior suprarenal arteries.|Phaeochromocytoma gives episodic hypertension.',
    'pineal body|Small pine-cone-shaped gland at the back of the third ventricle.|Makes melatonin for the sleep-wake cycle.|Posterior choroidal arteries.|Calcifies with age and is a landmark on X-ray.',
    'pituitary gland|Pea-sized gland in the sella turcica below the hypothalamus.|Anterior lobe makes TSH, ACTH, GH, FSH, LH and prolactin; posterior lobe releases ADH and oxytocin.|Superior and inferior hypophysial arteries.|Adenoma may cause bitemporal hemianopia.',
    'thymus|Gland behind the sternum.|T-cell maturation; largest in childhood and shrinks after puberty.|Internal thoracic and inferior thyroid arteries.|Thymoma is linked with myasthenia gravis.',
    'spleen|Largest lymphoid organ, behind the left ribs 9 to 11.|Filters blood, stores platelets and breaks down old red cells.|Splenic artery.|Ruptures after rib fractures; vaccines for encapsulated bacteria are needed after splenectomy.',
    'skin|The largest organ: epidermis and dermis, with a hypodermis below.|Barrier, thermoregulation and sensation.|Cutaneous plexuses.|',
    'hair|Keratin fibre grown from a follicle.|Protection and sensation.|Cutaneous arteries.|',
    'eyebrow|Band of hair above the orbit.|Keeps sweat and rain from the eye.|Supra-orbital and supratrochlear arteries.|',
    'lip|Muscular fold of the mouth bordered by skin and mucous membrane.|Speech, feeding and expression.|Superior and inferior labial arteries.|',
    'eyeball|The globe: fibrous (sclera and cornea), vascular (choroid, ciliary body, iris) and neural (retina) layers.|Light detection.|Ophthalmic artery: central retinal and ciliary arteries.|',
    'cornea|Clear front of the eye, the main refractive surface.|Focuses light; avascular and very sensitive.|None: gets oxygen from air and aqueous humour.|The ophthalmic nerve (nasociliary) carries corneal sensation; corneal transplants are rarely rejected.',
    'sclera|White opaque outer coat of the eye.|Protects the eye and gives attachment to the extra-ocular muscles.|Anterior ciliary arteries.|',
    'choroid|Vascular layer between the sclera and retina.|Nourishes the outer retina.|Short posterior ciliary arteries.|',
    'iris|Coloured muscular diaphragm in front of the lens.|The pupil size controls how much light enters; sphincter by parasympathetic (CN III) and dilator by sympathetic fibres.|Long posterior ciliary arteries and anterior ciliary arteries.|',
    'corona ciliaris|Ciliary processes of the ciliary body, folded part behind the iris.|Make aqueous humour.|Long posterior ciliary and anterior ciliary arteries.|Glaucoma means raised pressure from poor drainage of aqueous humour.',
    'lens|Clear biconvex disc behind the pupil.|Changes shape by ciliary muscle for near and far focus (accommodation).|None: nourished by aqueous humour.|Cataract is clouding of the lens.',
    'suspensory ligament of lens|Zonular fibres between the ciliary body and the lens.|Hold the lens in place and transmit ciliary muscle pull.|None.|',
    'vitreous body|Clear gel behind the lens.|Keeps the shape of the eye and holds the retina in place.|None.|Vitreous floaters and retinal detachment are connected.',
    'anterior chamber|Fluid-filled space between the cornea and iris.|Holds aqueous humour, which drains at the iridocorneal angle.|None.|Angle closure causes acute glaucoma.',
    'optic part of retina|Light-sensitive neural layer at the back of the eye.|Rods and cones detect light; the fovea gives sharpest vision.|Central retinal artery (end artery) and choroid capillaries.|Central retinal artery occlusion gives sudden painless loss of vision.',
    'tarsal plate|Dense fibrous plate that stiffens the eyelid.|Gives the lid its shape; the tarsal glands (Meibomian) lie in it.|Palpebral arcades.|A chalazion is a blocked tarsal gland.',
    'lacrimal gland|Gland in the upper lateral orbit.|Makes tears.|Lacrimal artery.|',
    'lacrimal canaliculus|Small tube from the punctum to the lacrimal sac.|Drains tears from the eye.|Palpebral branches.|',
    'lacrimal sac|Upper end of the nasolacrimal duct in a fossa of the lacrimal bone.|Collects tears from the canaliculi.|Angular artery.|Dacryocystitis is infection when tears cannot drain.',
    'nasolacrimal duct|Passage from the lacrimal sac to the inferior meatus of the nose.|Drains tears into the nose; this is why you sniffle when crying.|Angular and infra-orbital arteries.|Blockage in babies causes a watery eye.',
    'lacrimal lake|Pool of tears at the medial canthus.|Collects tears before they enter the puncta.|Palpebral arcades.|',
    'lacrimal bone|Small, thin bone of the medial orbit.|Holds the lacrimal sac fossa.|Angular artery.|',
    'common tendinous ring|Fibrous ring at the back of the orbit around the optic canal.|Gives origin to the four recti.|Ophthalmic artery.|',
    'check ligament|Fibrous expansion from the rectus tendon to the orbit wall.|Limits the movement of the eye.|Ophthalmic artery branches.|',
    'trochlea|Fibrocartilage pulley on the superior orbit margin.|Changes the direction of the superior oblique tendon.|Supratrochlear artery.|',
    'tendon of|Strong fibrous tendon of a muscle.|Transmits the muscle pull to its insertion.|Local arteries.|',
    'external ear|Auricle (pinna) and external acoustic meatus.|Funnels sound to the tympanic membrane.|Posterior auricular and superficial temporal arteries.|Cauliflower ear follows an untreated haematoma.',
    'choroid plexus|Vascular fringe in the ventricles that makes cerebrospinal fluid.|Makes about 500 mL of CSF per day.|Choroidal arteries.|Choroid plexus papillomas can cause hydrocephalus.',
    'flexor retinaculum|Thick fibrous band across the front of the wrist, over the carpal tunnel.|Holds the flexor tendons and median nerve in place.|Anterior carpal arch.|Carpal tunnel syndrome compresses the median nerve under it.',
    'linea alba|Fibrous midline raphe from the xiphoid to the pubic symphysis.|Joins the rectus sheaths.|Superior and inferior epigastric arteries.|A common site for midline incisions and hernias.',
    'interosseous membrane|Strong sheet between two parallel bones (radius–ulna or tibia–fibula).|Transmits force and gives muscle attachment.|Interosseous arteries.|',
    'calcaneal tendon|Achilles tendon: the thickest and strongest tendon of the body, from gastrocnemius and soleus to the calcaneus.|Plantarflexion for walking, running and jumping.|Posterior tibial and fibular arteries.|Rupture gives a positive Thompson test; tendinopathy is common in runners.',
    'tensor fasciae latae|Anterior iliac crest → iliotibial tract.|Tenses the fascia lata and abducts and medially rotates the hip.|Superior gluteal nerve.|Lateral circumflex femoral artery.|',
    'long plantar ligament|Strong ligament on the sole from the calcaneus to the cuboid and metatarsals.|Supports the lateral longitudinal arch.|Plantar arteries.|',
    'pharyngeal raphe|Midline fibrous band on the back of the pharynx.|Gives attachment to the constrictors.|Ascending pharyngeal artery.|',
    'pterygomandibular raphe|Tendinous band between the buccinator and the superior pharyngeal constrictor.|Gives attachment to both muscles.|Facial artery branches.|',
    'conus elasticus|Elastic membrane under the vocal folds.|Forms the vocal ligament at its upper edge.|Cricothyroid artery.|',
    'thyrohyoid membrane|Fibrous sheet between the hyoid and the thyroid cartilage.|The internal laryngeal nerve and superior laryngeal vessels pierce it.|Superior laryngeal artery.|',
    'cricothyroid ligament|Median ligament between the cricoid and thyroid cartilages.|Site for cricothyroidotomy in an airway emergency.|Cricothyroid artery.|',
    'thyro-epiglottic ligament|Ligament from the thyroid cartilage to the epiglottis stalk.|Anchors the epiglottis.|Laryngeal arteries.|',
    'hyo-epiglottic ligament|Ligament from the hyoid to the epiglottis.|Anchors the epiglottis.|Laryngeal arteries.|',
    'vocal ligament|Free upper edge of the conus elasticus.|Forms the core of the vocal fold.|Laryngeal arteries.|',
    'stylohyoid ligament|Fibrous cord from the styloid process to the lesser horn of the hyoid.|Suspends the hyoid.|Ascending pharyngeal artery.|It can ossify (Eagle syndrome).',
    'intermediate tendon|Tendon between two bellies of a muscle.|Links the two muscle parts.|Local arteries.|',
    'tendinous arch of levator ani|Thickened fascia on obturator internus from which levator ani arises.|Anchors the pelvic floor.|Pudendal artery.|'
  ].map(s => { const p = s.split('|'); return { key: p[0], d: p[1], k: p[2], a: p[3], c: p[4] }; }).sort((x, y) => y.key.length - x.key.length);
  function organ(name, base) {
    const lower = base.toLowerCase();
    const m = ORGAN.find(b => at(lower, b.key));
    if (!m) return null;
    const o = { d: m.d, k: m.k, a: m.a };
    if (m.c) o.c = m.c;
    if (lower !== m.key && !/^(left|right)$/.test(lower.replace(m.key, '').trim())) o.d = `${cap(name)}. ${m.d}`;
    return o;
  }


  // ---------- Vessels ----------
  // key | where it comes from and goes | what it supplies or drains | clinical
  const VESSEL = [
    'ascending aorta|Rises from the aortic valve inside the pericardium.|Gives the right and left coronary arteries.|Aortic root aneurysm and dissection start here.',
    'arch of aorta|Curves over the left main bronchus at T4/T5.|Gives the brachiocephalic trunk, left common carotid and left subclavian arteries.|Coarctation lies near the ligamentum arteriosum.',
    'descending thoracic aorta|Runs down the posterior mediastinum from T4 to the aortic hiatus at T12.|Posterior intercostal, bronchial and oesophageal branches.|Rupture after deceleration injuries occurs at the isthmus.',
    'descending aorta|Continues down from the arch to the diaphragm and beyond.|Supplies the chest wall, oesophagus and the abdominal organs.|',
    'abdominal aorta|Passes the aortic hiatus at T12 and divides into the common iliac arteries at L4.|Celiac, superior and inferior mesenteric, renal, gonadal and lumbar arteries.|Aneurysm above 5.5 cm usually needs repair.',
    'brachiocephalic artery|First branch of the aortic arch, on the right.|Divides into the right common carotid and right subclavian arteries.|',
    'common carotid artery|Right from the brachiocephalic trunk, left from the aortic arch.|Divides at C4 (top of the thyroid cartilage) into the internal and external carotid arteries.|The carotid pulse is felt here; the carotid sinus is at the bifurcation.',
    'internal carotid artery|From the carotid bifurcation through the carotid canal to the circle of Willis.|Brain and eye (via the ophthalmic artery).|Atherosclerotic stenosis at the origin is a common cause of stroke and amaurosis fugax.',
    'subclavian artery|Right from the brachiocephalic trunk, left from the arch; passes over the first rib.|Becomes the axillary artery; gives vertebral, internal thoracic and thyrocervical branches.|Subclavian steal can reverse flow in the vertebral artery.',
    'vertebral artery|From the subclavian artery up the foramina transversaria of C6 to C1.|Joins its partner to form the basilar artery (posterior circulation of the brain).|Neck manipulation may rarely dissect it.',
    'basilar artery|Formed by the two vertebral arteries at the pontomedullary junction.|Pons, cerebellum and (by dividing) the posterior cerebral arteries.|Occlusion can cause locked-in syndrome.',
    'internal thoracic artery|From the subclavian artery, runs behind the costal cartilages next to the sternum.|Anterior chest wall and breast; ends as the superior epigastric and musculophrenic arteries.|Used for coronary artery bypass grafts.',
    'thyrocervical trunk|Short trunk from the subclavian artery.|Inferior thyroid, suprascapular and transverse cervical arteries.|',
    'costocervical trunk|From the subclavian artery behind scalenus anterior.|Deep cervical and superior intercostal arteries.|',
    'inferior thyroid artery|From the thyrocervical trunk.|Thyroid and parathyroid glands, larynx and oesophagus.|Close to the recurrent laryngeal nerve in thyroid surgery.',
    'suprascapular artery|From the thyrocervical trunk, passes over the superior transverse scapular ligament.|Supraspinatus and infraspinatus.|',
    'transverse cervical artery|From the thyrocervical trunk.|Trapezius and the rhomboids (via the dorsal scapular).|',
    'dorsal scapular artery|From the transverse cervical or subclavian.|Rhomboids and levator scapulae.|',
    'superficial cervical artery|From the thyrocervical trunk.|Trapezius and the superficial neck.|',
    'deep cervical artery|From the costocervical trunk.|Deep muscles of the back of the neck.|',
    'superior intercostal artery|From the costocervical trunk.|The first two posterior intercostal spaces.|',
    'axillary artery|From the lateral border of the first rib to the lower border of teres major.|Shoulder and chest wall; divided into 3 parts by pectoralis minor.|Dislocation of the shoulder can tear it.',
    'brachial artery|Continues the axillary artery in the arm.|Arm and forearm; divides in the cubital fossa into the radial and ulnar arteries.|Used for blood pressure measurement; supracondylar fractures can injure it.',
    'deep brachial artery|From the brachial artery just below teres major.|Triceps; accompanies the radial nerve in the radial groove.|',
    'radial artery|Lateral branch of the brachial artery.|Lateral forearm and thumb side of the hand; forms the deep palmar arch.|The radial pulse is felt at the wrist and Allen test checks the hand circulation.',
    'ulnar artery|Medial branch of the brachial artery.|Medial forearm; forms the superficial palmar arch.|',
    'common interosseous artery|From the ulnar artery.|Divides into the anterior and posterior interosseous arteries.|',
    'anterior interosseous artery|From the common interosseous artery.|Deep flexor muscles of the forearm.|',
    'palmar arch|Arterial arch in the palm: superficial (ulnar) and deep (radial).|Digital arteries to the fingers.|Hand circulation survives if one forearm artery is blocked.',
    'circumflex scapular artery|From the subscapular artery.|Muscles of the scapular region.|',
    'subscapular artery|Largest branch of the axillary artery.|Subscapularis, latissimus dorsi, and the scapular anastomosis.|',
    'thoracodorsal artery|From the subscapular artery.|Latissimus dorsi.|',
    'lateral thoracic artery|From the axillary artery.|Serratus anterior, pectoral muscles and the breast.|',
    'thoraco-acromial artery|From the axillary artery.|Deltoid, pectoral muscles and acromion area.|',
    'circumflex humeral artery|Anterior and posterior branches of the axillary artery.|Deltoid and shoulder joint.|The posterior one runs with the axillary nerve.',
    'celiac|The first unpaired branch of the abdominal aorta at T12.|Foregut: left gastric, splenic and common hepatic arteries.|',
    'common hepatic artery|From the celiac trunk.|Divides into the hepatic artery proper and the gastroduodenal artery.|',
    'hepatic artery proper|From the common hepatic artery, in the free edge of the lesser omentum.|Liver, gallbladder; divides into the right and left hepatic arteries.|',
    'gastric artery|From the celiac trunk (left) or the hepatic artery (right).|Stomach along the lesser curvature.|',
    'splenic artery|Largest branch of the celiac trunk, along the upper border of the pancreas.|Spleen, pancreas and stomach.|Aneurysm of this artery is common in pregnancy.',
    'gastro-epiploic artery|From the gastroduodenal (right) or the splenic (left) artery.|Greater curvature of the stomach.|',
    'pancreatic artery|Branches of the splenic artery.|Pancreas.|',
    'pancreaticoduodenal artery|From the gastroduodenal (superior) and superior mesenteric (inferior) arteries.|Head of the pancreas and the duodenum.|',
    'superior mesenteric artery|From the abdominal aorta at L1.|Midgut: small intestine to the mid transverse colon.|Embolism causes mesenteric ischaemia with pain out of proportion to signs.',
    'inferior mesenteric artery|From the abdominal aorta at L3.|Hindgut: distal transverse colon to the upper rectum.|',
    'ileocolic artery|Last branch of the superior mesenteric artery on its right side.|Terminal ileum, caecum and appendix.|',
    'colic artery|Right, middle and left colic arteries.|Colon; they form the marginal artery along the colon.|',
    'marginal artery|Arterial arcade along the mesenteric border of the colon.|Links the superior and inferior mesenteric territories.|Watershed at the splenic flexure (Griffiths point).|',
    'ileal artery|From the superior mesenteric artery.|Ileum.|',
    'sigmoid artery|From the inferior mesenteric artery.|Sigmoid colon.|',
    'cecal artery|From the ileocolic artery.|Caecum.|',
    'appendicular artery|From the ileocolic artery, through the mesoappendix.|Appendix.|An end artery, so thrombosis leads to gangrene.',
    'superior rectal artery|Continuation of the inferior mesenteric artery.|Upper rectum.|',
    'renal artery|From the abdominal aorta at L1–L2; the right is longer and passes behind the IVC.|Kidney; divides into anterior and posterior divisions and segmental arteries.|Renal artery stenosis causes secondary hypertension.',
    'suprarenal artery|Superior (from the inferior phrenic), middle (from the aorta) and inferior (from the renal) arteries.|Adrenal gland.|',
    'testicular artery|From the abdominal aorta at L2, runs through the inguinal canal.|Testis and epididymis.|',
    'inferior phrenic artery|From the abdominal aorta or the celiac trunk.|Inferior surface of the diaphragm and the adrenal gland.|',
    'lumbar artery|Paired segmental branches of the abdominal aorta.|Posterior abdominal wall and spinal cord.|',
    'common iliac artery|Terminal branch of the aorta at L4.|Divides into the internal and external iliac arteries.|',
    'internal iliac artery|From the common iliac artery.|Pelvic organs, perineum, gluteal region and the medial thigh.|',
    'external iliac artery|From the common iliac artery, along the psoas to the inguinal ligament.|Becomes the femoral artery; gives the inferior epigastric and deep circumflex iliac arteries.|',
    'inferior epigastric artery|From the external iliac artery.|Rectus abdominis; marks the deep inguinal ring (Hesselbach triangle).|Medial to the artery: direct hernia; lateral: indirect hernia.',
    'superior epigastric artery|From the internal thoracic artery.|Upper rectus abdominis; anastomoses with the inferior epigastric.|',
    'superficial epigastric artery|From the femoral artery.|Skin of the lower abdominal wall.|',
    'femoral artery|Continues the external iliac artery below the inguinal ligament; in the femoral triangle.|Thigh and, through the popliteal artery, the leg.|The femoral pulse is felt at the mid-inguinal point; used for catheterisation.',
    'lateral circumflex femoral artery|From the profunda femoris.|Lateral thigh muscles.|',
    'medial circumflex femoral artery|From the profunda femoris.|Head and neck of the femur.|Damage in femoral neck fractures can cause avascular necrosis.',
    'popliteal artery|Continues the femoral artery through the adductor hiatus; lies deep in the popliteal fossa.|Knee joint; divides into the anterior and posterior tibial arteries.|Popliteal aneurysm is the commonest peripheral aneurysm.',
    'genicular artery|Superior, middle and inferior branches of the popliteal artery.|Knee joint (genicular anastomosis).|',
    'anterior tibial artery|From the popliteal artery, through the interosseous membrane.|Anterior compartment; continues as the dorsalis pedis artery.|',
    'posterior tibial artery|From the popliteal artery, behind the medial malleolus.|Posterior and plantar compartments; divides into the medial and lateral plantar arteries.|The posterior tibial pulse is felt behind the medial malleolus.',
    'dorsalis pedis artery|Continuation of the anterior tibial artery on the dorsum of the foot.|Dorsum of the foot.|Its pulse lateral to the extensor hallucis longus tendon tests peripheral arterial disease.',
    'plantar arch|Deep arterial arch of the foot from the lateral plantar artery.|Plantar metatarsal and digital arteries.|',
    'plantar artery|Medial and lateral plantar arteries from the posterior tibial.|Sole of the foot.|',
    'pulmonary trunk|Leaves the right ventricle and divides under the arch of the aorta.|Carries deoxygenated blood to the lungs via the right and left pulmonary arteries.|Saddle embolus at the bifurcation is fatal.',
    'pulmonary artery|Right and left branches of the pulmonary trunk.|Carry deoxygenated blood to the lungs; the only arteries that do.|Pulmonary embolism occludes branches.',
    'bronchial artery|From the descending thoracic aorta.|Supplies the bronchi and lung tissue itself (nutrition).|',
    'esophageal artery|Branches of the thoracic aorta.|Oesophagus.|',
    'intercostal artery|Posterior from the aorta, anterior from the internal thoracic artery.|Chest wall; runs under the lower border of each rib.|Chest drains go above the rib to avoid it.',
    'anterior cerebral artery|From the internal carotid artery.|Medial surface of the frontal and parietal lobes.|Occlusion gives contralateral leg weakness.',
    'middle cerebral artery|Largest branch of the internal carotid artery.|Lateral cerebral surface: motor and sensory areas of the face and arm, and speech areas.|The commonest stroke site.',
    'posterior cerebral artery|From the basilar artery.|Occipital lobe and the inferior temporal lobe.|Occlusion causes contralateral homonymous hemianopia.',
    'anterior communicating artery|Joins the two anterior cerebral arteries.|Part of the circle of Willis.|The commonest site of berry aneurysm.',
    'posterior communicating artery|Joins the internal carotid and posterior cerebral arteries.|Part of the circle of Willis.|Aneurysm can compress the oculomotor nerve and cause a dilated pupil.',
    'anterior choroidal artery|From the internal carotid artery.|Choroid plexus, internal capsule and optic tract.|',
    'anterior inferior cerebellar artery|From the basilar artery.|Lateral pons and anterior cerebellum.|',
    'posterior inferior cerebellar artery|From the vertebral artery.|Lateral medulla and the inferior cerebellum.|PICA occlusion gives Wallenberg syndrome.',
    'superior cerebellar artery|From the basilar artery.|Upper cerebellum and midbrain.|',
    'anterior spinal artery|Formed from the vertebral arteries.|Anterior two-thirds of the spinal cord.|Occlusion spares the dorsal columns.',
    'ophthalmic artery|From the internal carotid artery, through the optic canal.|Eye, orbit and forehead; gives the central retinal artery.|',
    'pericallosal artery|Continuation of the anterior cerebral artery.|Corpus callosum.|',
    'callosomarginal artery|Branch of the anterior cerebral artery.|Medial frontal lobe.|',
    'ulnar recurrent artery|From the ulnar artery.|Elbow anastomosis.|',
    'radial recurrent artery|From the radial artery.|Elbow anastomosis.|',
    'collateral artery|Collateral arteries of the arm.|Elbow anastomosis.|',
    'coronary artery|Left and right coronary arteries arise from the aortic sinuses.|Supply the heart muscle.|Atherosclerosis causes angina and myocardial infarction.',
    'conus artery|Branch of the right coronary artery.|Right ventricular outflow tract (conus arteriosus).|',
    'cervical vein|',
    // Veins
    'superior vena cava|Formed by the two brachiocephalic veins behind the 1st costal cartilage.|Drains the head, neck, arms and chest wall into the right atrium.|SVC obstruction causes facial swelling and distended neck veins.',
    'inferior vena cava|Formed by the common iliac veins at L5; passes through the diaphragm at T8.|Drains the lower body to the right atrium.|Pregnancy can compress it when lying supine.',
    'azygos vein|Ascends on the right of the vertebral column.|Drains the posterior thoracic wall; arches over the right lung root into the SVC.|Collateral route between the IVC and SVC.',
    'hemiazygos vein|Ascends on the left of the vertebral column.|Drains the left lower posterior intercostal spaces; crosses to the azygos at T8–T9.|',
    'accessory hemiazygos vein|On the left of the thoracic vertebrae.|Drains the left upper intercostal spaces into the azygos.|',
    'brachiocephalic vein|Formed behind the sternoclavicular joint by the internal jugular and subclavian veins.|Drains the head, neck and upper limb; the left is longer.|',
    'internal jugular vein|Leaves the skull at the jugular foramen and runs with the carotid.|Drains the brain, face and neck.|Used for central venous access.',
    'subclavian vein|Continuation of the axillary vein over the first rib.|Drains the upper limb.|Used for central lines; risk of pneumothorax.',
    'axillary vein|From the basilic and brachial veins to the first rib.|Drains the upper limb and chest wall.|',
    'cephalic vein|Along the lateral side of the arm, in the deltopectoral groove.|Superficial drainage of the lateral hand and forearm.|Used for venous access.',
    'basilic vein|Along the medial side of the arm.|Superficial drainage of the medial hand and forearm.|',
    'median cubital vein|Links the cephalic and basilic veins in the cubital fossa.|Classic site for venepuncture.|',
    'median antebrachial vein|Along the front of the forearm.|Superficial drainage of the forearm.|',
    'brachial vein|Paired veins with the brachial artery.|Deep drainage of the arm.|',
    'radial vein|Paired veins with the radial artery.|Deep drainage of the forearm and hand.|',
    'ulnar vein|Paired veins with the ulnar artery.|Deep drainage of the forearm and hand.|',
    'great saphenous vein|Starts at the medial dorsal venous arch and ends at the saphenofemoral junction.|Drains the medial leg and thigh; the longest vein in the body.|Used for bypass grafts; varicose veins; passes in front of the medial malleolus.',
    'small saphenous vein|Starts behind the lateral malleolus and drains into the popliteal vein.|Drains the lateral leg.|Close to the sural nerve.',
    'femoral vein|Continues the popliteal vein; medial to the femoral artery.|Deep drainage of the leg.|Deep vein thrombosis; used for venous access.',
    'popliteal vein|Joins the anterior and posterior tibial veins; behind the knee.|Deep drainage of the calf and knee.|',
    'tibial vein|Paired veins with the tibial arteries.|Deep drainage of the leg.|Common site of deep vein thrombosis.',
    'fibular vein|Paired veins with the fibular artery.|Deep drainage of the lateral leg.|',
    'common iliac vein|From the external and internal iliac veins.|Join to form the IVC.|The left is crossed by the right common iliac artery (May-Thurner syndrome).',
    'external iliac vein|Continues the femoral vein.|Drains the lower limb.|',
    'internal iliac vein|Drains the pelvic organs and gluteal region.|Joins the external iliac vein.|',
    'renal vein|Leaves the renal hilum in front of the renal artery.|Drains the kidney to the IVC; the left is longer and crosses in front of the aorta.|Left testicular or ovarian vein drains into the left renal vein.',
    'testicular vein|Pampiniform plexus drains into it.|Drains the testis; left into the left renal vein, right into the IVC.|Left varicocele is common.',
    'suprarenal vein|Leaves the adrenal gland.|Left drains into the left renal vein, right directly into the IVC.|',
    'lumbar vein|Segmental veins of the posterior abdominal wall.|Drain into the IVC or the ascending lumbar veins.|',
    'ascending lumbar vein|Longitudinal vein linking lumbar veins on each side.|Joins the azygos on the right and the hemiazygos on the left.|',
    'hepatic portal vein|Formed behind the neck of the pancreas by the splenic and superior mesenteric veins.|Carries nutrient-rich blood from the gut to the liver.|Portal hypertension opens up portosystemic anastomoses (oesophageal varices, caput medusae, haemorrhoids).',
    'portal vein|Carries blood from the gastrointestinal tract, spleen and pancreas to the liver.|Divides into the right and left portal veins.|Portal hypertension causes ascites and varices.',
    'hepatic vein|Three large veins (right, middle and left) leave the liver.|Drain the liver into the IVC.|Budd-Chiari syndrome follows hepatic vein thrombosis.',
    'splenic vein|From the spleen, behind the pancreas.|Joins the superior mesenteric vein to form the portal vein.|',
    'superior mesenteric vein|Right of the superior mesenteric artery.|Drains the small intestine and the right colon.|',
    'inferior mesenteric vein|Drains the left colon and the rectum.|Usually joins the splenic vein.|',
    'gastric vein|Left and right gastric veins.|Drain the stomach to the portal vein.|They anastomose with the oesophageal veins.',
    'gastroepiploic vein|Along the greater curvature.|Drains the stomach and the greater omentum.|',
    'colic vein|Right, middle and left colic veins.|Drain the colon.|',
    'ileocolic vein|From the terminal ileum, caecum and appendix.|Drains to the superior mesenteric vein.|',
    'rectal vein|Superior (portal), middle and inferior (systemic).|Drain the rectum and anal canal.|A portosystemic anastomosis that forms haemorrhoids.',
    'great cardiac vein|Runs up the anterior interventricular groove beside the LAD.|Drains the front of the heart to the coronary sinus.|',
    'middle cardiac vein|Runs in the posterior interventricular groove.|Drains the back of the heart to the coronary sinus.|',
    'small cardiac vein|Runs in the right atrioventricular groove.|Drains the right heart to the coronary sinus.|',
    'anterior cardiac vein|Small veins on the front of the right ventricle.|Drain directly into the right atrium.|',
    'coronary sinus|Large vein in the posterior atrioventricular groove.|Collects most of the venous blood of the heart into the right atrium.|',
    'posterior vein of ventricle|On the back of the left ventricle.|Drains to the coronary sinus.|',
    'pulmonary vein|Two on each side, from the lungs to the left atrium.|Carry oxygenated blood; the only veins that do.|',
    'dorsal venous arch of foot|Network on the dorsum of the foot.|Source of the great and small saphenous veins.|',
    'dorsal venous network of hand|Network on the back of the hand.|Gives rise to the cephalic and basilic veins.|',
    'deep femoral vein|Companion of the profunda femoris artery.|Drains the thigh to the femoral vein.|',
    'genicular vein|Veins from the knee joint.|Drain to the popliteal vein.|',
    'subcostal vein|Below the 12th rib.|Drains to the azygos or hemiazygos vein.|',
    'intercostal vein|Posterior intercostal veins drain into the azygos system, anterior into the internal thoracic vein.|Drain the chest wall.|',
    'internal thoracic vein|Paired veins with the internal thoracic artery.|Drain the chest wall to the brachiocephalic vein.|',
    'epigastric vein|Superior and inferior epigastric veins.|Drain the anterior abdominal wall.|',
    'phrenic vein|Inferior and superior phrenic veins.|Drain the diaphragm.|',
    'gluteal vein|Superior and inferior gluteal veins.|Drain the gluteal region.|',
    'sacral vein|Lateral and median sacral veins.|Drain the sacrum.|',
    'iliolumbar vein|From the iliolumbar region.|Drains to the internal or common iliac vein.|',
    'obturator vein|From the obturator region.|Drains to the internal iliac vein.|',
    'pudendal vein|Internal pudendal vein.|Drains the perineum.|',
    'circumflex scapular vein|Scapular region.|Drains to the subscapular vein.|',
    'subscapular vein|Scapular region.|Drains to the axillary vein.|',
    'thoracodorsal vein|From latissimus dorsi.|Drains to the subscapular vein.|',
    'suprascapular vein|Shoulder region.|Drains to the external jugular or subclavian vein.|',
    'lateral thoracic vein|From the chest wall.|Drains to the axillary vein.|',
    'circumflex humeral vein|Shoulder region.|Drains to the axillary vein.|',
    'musculophrenic vein|Along the costal margin.|Drains to the internal thoracic vein.|',
    'palmar venous arch|Superficial and deep palmar arches.|Drain the hand into the forearm veins.|',
    'palmar digital vein|Veins of the fingers.|Drain into the palmar venous arches.|',
    'metacarpal vein|Dorsal and palmar metacarpal veins.|Drain the hand.|',
    'plantar venous arch|Venous arch on the sole.|Drains the foot.|',
    'plantar metatarsal vein|Veins in the foot.|Drain the toes to the plantar arch.|',
    'lingular vein|Superior and inferior lingular veins.|Drain the lingula of the left upper lobe.|',
    'tributary of middle hepatic vein|Small hepatic vein tributary.|Drains a liver segment into the middle hepatic vein.|',
    'tributary of hepatic vein|Small hepatic vein tributary.|Drains a liver segment into the hepatic vein.|',
    'tributary of plantar venous arch|Small vein of the foot.|Drains toward the plantar venous arch.|',
    'marginal vein|Lateral venous arch of the foot or colon.|Drains the structure into larger veins.|',
    'ileal vein|From the ileum.|Drains to the superior mesenteric vein.|',
    'sigmoid vein|From the sigmoid colon.|Drains to the inferior mesenteric vein.|',
    'pancreaticoduodenal vein|Head of pancreas and duodenum.|Drains to the superior mesenteric or portal vein.|',
    'trunk of portal vein|Main portal vein trunk.|Carries blood to the liver.|'
  ].map(s => { const p = s.split('|'); return { key: p[0], d: p[1], k: p[2], c: p[3] }; }).filter(m => m.d).sort((x, y) => y.key.length - x.key.length);

  const COUINAUD = { i: 'caudate lobe (I)', ii: 'left lateral superior segment (II)', iii: 'left lateral inferior segment (III)', iv: 'left medial segment (IV)', v: 'right anterior inferior segment (V)', vi: 'right posterior inferior segment (VI)', vii: 'right posterior superior segment (VII)', viii: 'right anterior superior segment (VIII)' };

  function vessel(name, base, system) {
    const lower = base.toLowerCase();
    const isVein = system === 'venous' || /\bvein|vena|sinus\b/.test(lower);
    const kind = isVein ? 'vein' : 'artery';
    let m;
    const seg = lower.match(/hepatovenous segment ([ivx]+)$/);
    if (seg) {
      const label = COUINAUD[seg[1]];
      return { d: label ? `Liver ${label} in the Couinaud scheme, here shown as the part of the liver drained by its hepatic vein.` : `Hepatovenous segment ${seg[1].toUpperCase()}: a part of the liver defined by its venous drainage.`, k: 'Each segment has its own portal triad (portal vein, hepatic artery, bile duct) and its own venous drainage, so it can be removed separately.', c: 'Segment anatomy guides liver resection and transplant surgery.' };
    }
    // Lung segmental vessels
    if (/(segmental|lingular|basal).*(artery|vein)$/.test(lower) && !/renal|hepatic|portal|ureteric|pancrea|cerebr|cardiac|colic|ileal|tributary|interventricular|pulmonary trunk/.test(lower) && /^(?:left |right )?(?:(?:apical|anterior|posterior|lateral|medial|superior|inferior|first|second|lingular|basal|part) ?)+/.test(lower)) {
      const side = /\bleft\b/i.test(name) ? 'left' : /\bright\b/i.test(name) ? 'right' : '';
      const seg2 = lower.replace(/\b(left|right)\b\s*/g, '').replace(/ (segmental )?(artery|vein)$/, '').replace(/^(\w+ (?:part|branch) of )/, '');
      return isVein ? { d: `${cap(name)}: a tributary of the pulmonary vein from the ${seg2} bronchopulmonary segment${side ? ' of the ' + side + ' lung' : ''}.`, k: 'Pulmonary veins carry oxygenated blood to the left atrium; they run between segments, not with the bronchi.', c: 'A segmentectomy is planned along these intersegmental veins.' }
        : { d: `${cap(name)}: a segmental branch of the pulmonary artery to the ${seg2} bronchopulmonary segment${side ? ' of the ' + side + ' lung' : ''}.`, k: 'Pulmonary arteries carry deoxygenated blood and run beside the segmental bronchus.', c: 'Pulmonary embolism blocks branches like this and causes wedge-shaped infarcts.' };
    }
    // Prefer the same type (artery or vein) when the key names one of them
    const same = VESSEL.filter(v => at(lower, v.key) && !(isVein && /artery|aorta/.test(v.key)) && !(!isVein && /vein|vena/.test(v.key)));
    m = same[0] || null;
    const nl = name.toLowerCase().replace(/\s+/g, ' ');
    const br = nl.match(/^(.+?) (branch(?:es)?|tributary) (?:of|to) (.+)$/);
    const set = nl.match(/^set of (.+?) (branches|tributaries) of (.+)$/);
    if (m && !br && !set) {
      const o = { d: m.d, k: m.k };
      if (m.c) o.c = m.c;
      if (lower !== m.key) o.d = `${cap(name)}. ${m.d}`;
      return o;
    }
    if (br || set) {
      const x = (br || set)[1], y = (br || set)[3];
      const what = (br && br[2] === 'tributary') ? 'tributary' : 'branch';
      const hepatic = /hepatic|portal|biliary/.test(lower);
      const par = m ? `This vessel belongs to the territory of the ${y}.` : '';
      return { d: `${cap(name)}: ${set ? 'a set of ' + x + ' ' + (what === 'tributary' ? 'tributaries' : 'branches') : 'a ' + what + ' (' + x + ')'} of the ${y}.`, k: isVein ? 'Veins collect blood from the tissue and join larger veins on the way to the heart; many have valves and run alongside arteries.' : 'Arteries carry blood away from the heart in progressively smaller branches to a defined territory.', c: hepatic ? 'Learning the segmental vessels explains liver resection and why segments can be removed separately.' : undefined, extra: par };
    }
    return isVein
      ? { d: `${cap(name)}: a vein that returns blood toward the heart.`, k: 'Veins have thinner walls than arteries, valves in limbs, and often run as paired companions of arteries.' }
      : { d: `${cap(name)}: an artery that carries blood from the heart to a territory.`, k: 'Arteries have thick elastic and muscular walls; the pulse can be felt where a large artery lies near the surface.' };
  }

  // ---------- Heart and fall-back ----------
  const HEART = [
    'aortic valve|Valve between the left ventricle and the aorta with three semilunar cusps (right, left, posterior).|Opens in systole and closes in diastole to stop backflow; the coronary arteries arise behind two of its cusps.|Aortic stenosis causes a systolic murmur and syncope on exertion.',
    'pulmonary valve|Valve between the right ventricle and pulmonary trunk with three semilunar cusps.|Prevents backflow into the right ventricle.|Auscultated at the left 2nd intercostal space.',
    'mitral valve|Bicuspid valve between the left atrium and left ventricle.|Closes in systole; its cusps are held by chordae tendineae.|Mitral regurgitation and stenosis are common; prolapse is frequent.',
    'tricuspid valve|Valve between the right atrium and right ventricle with anterior, posterior and septal leaflets.|Prevents backflow into the right atrium.|Endocarditis in IV drug users often affects it.',
    'left atrium|Posterior chamber that receives the four pulmonary veins.|Pumps oxygenated blood into the left ventricle.|Atrial fibrillation clots form in the appendage.',
    'right atrium|Receives blood from the SVC, IVC and coronary sinus.|Pumps blood into the right ventricle; contains the SA node near the SVC.|The fossa ovalis marks the foetal foramen ovale.',
    'left ventricle|Thick-walled chamber forming the apex and left border of the heart.|Pumps oxygenated blood into the aorta at high pressure.|Hypertrophy follows hypertension or aortic stenosis.',
    'right ventricle|Forms most of the anterior surface of the heart.|Pumps blood to the lungs through the pulmonary valve.|Right ventricular failure follows lung disease (cor pulmonale).',
    'wall of ventricle|Myocardium of the ventricle.|Contracts to eject blood.|Infarction affects wall segments by coronary artery territory.',
    'wall of left atrium|Thin muscular wall of the left atrium.|Receives and pumps blood.|',
    'wall of right atrium|Thin muscular wall of the right atrium.|Receives and pumps blood.|',
    'lateral ventricle|Large C-shaped CSF-filled cavity inside each cerebral hemisphere.|Holds choroid plexus that makes CSF; drains through the interventricular foramen.|Hydrocephalus enlarges the ventricles.',
    'third ventricle|Midline CSF space between the thalami.|Receives CSF from the lateral ventricles and drains by the cerebral aqueduct.|',
    'fourth ventricle|CSF space between the pons, medulla and cerebellum.|Drains CSF into the subarachnoid space through the foramina of Luschka and Magendie.|',
    'interventricular foramen|Foramen of Monro joining a lateral ventricle to the third ventricle.|Allows the passage of CSF.|Blockage causes unilateral hydrocephalus.'
  ].map(s => { const p = s.split('|'); return { key: p[0], d: p[1], k: p[2], c: p[3] }; }).sort((x, y) => y.key.length - x.key.length);

  function heart(name, base) {
    const lower = name.toLowerCase();
    const m = HEART.find(h => at(lower, h.key));
    if (!m) return null;
    const o = { d: m.d, k: m.k };
    if (m.c) o.c = m.c;
    if (/cusp|leaflet/.test(lower)) o.d = `${cap(name)}. This is part of the valve. ${m.d}`;
    else if (/cavity/.test(lower)) o.d = `${cap(name)}: the chamber space. ${m.d}`;
    return o;
  }


  // ---------- Route to or from the heart ----------
  // [pattern, parent, parent if left]. Arteries: parent = the vessel it comes from. Veins: parent = the vessel it drains into.
  const ART = [
    [/^ascending aorta$/, 'left ventricle'], [/^arch of aorta$/, 'ascending aorta'], [/^descending (thoracic )?aorta$/, 'arch of aorta'], [/^abdominal aorta$/, 'descending thoracic aorta'],
    [/^brachiocephalic artery$/, 'arch of aorta'], [/^(common carotid|subclavian) artery$/, 'brachiocephalic artery', 'arch of aorta'],
    [/^internal carotid artery$/, 'common carotid artery'], [/^vertebral artery$/, 'subclavian artery'], [/^basilar artery$/, 'vertebral artery'],
    [/^internal thoracic artery$/, 'subclavian artery'], [/^(thyrocervical|costocervical) trunk$/, 'subclavian artery'],
    [/^(inferior thyroid|suprascapular|transverse cervical|superficial cervical) artery$/, 'thyrocervical trunk'], [/^dorsal scapular artery$/, 'transverse cervical artery'],
    [/^(deep cervical|superior intercostal) artery$/, 'costocervical trunk'],
    [/^(first|second) posterior intercostal artery$/, 'superior intercostal artery'], [/^(posterior intercostal arteries|posterior intercostal artery|bronchial artery|esophageal artery|subcostal artery)$/, 'descending thoracic aorta'],
    [/^(superior epigastric|musculophrenic) artery$/, 'internal thoracic artery'],
    [/^axillary artery$/, 'subclavian artery'], [/^brachial artery$/, 'axillary artery'], [/^deep brachial artery$/, 'brachial artery'],
    [/^(radial|ulnar) artery$/, 'brachial artery'], [/^(superior|inferior) ulnar collateral artery$/, 'brachial artery'],
    [/^common interosseous artery$/, 'ulnar artery'], [/^(anterior|posterior|recurrent) interosseous artery$/, 'common interosseous artery'],
    [/^radial recurrent artery$/, 'radial artery'], [/^(anterior|posterior) ulnar recurrent artery$/, 'ulnar artery'],
    [/^(arteria princeps pollicis|arteria radialis indicis)$/, 'radial artery'], [/^deep palmar arch$/, 'radial artery'], [/^superficial palmar arterial arch$/, 'ulnar artery'],
    [/^palmar metacarpal artery$/, 'deep palmar arch'], [/^(first|second|third|fourth) common palmar digital artery$/, 'superficial palmar arterial arch'],
    [/^(lateral|medial) proper palmar digital artery of .+$/, 'superficial palmar arterial arch'],
    [/^(subscapular|lateral thoracic|thoraco-acromial|anterior circumflex humeral|posterior circumflex humeral) artery$/, 'axillary artery'], [/^(circumflex scapular|thoracodorsal) artery$/, 'subscapular artery'],
    [/^(celiac artery|celiac trunk)$/, 'abdominal aorta'], [/^(common hepatic|splenic) artery$/, 'celiac trunk'], [/^gastric artery$/, 'celiac trunk'], [/^hepatic artery proper$/, 'common hepatic artery'],
    [/^(gastroduodenal|trunk of gastroduodenal) artery$/, 'common hepatic artery'], [/^gastro-epiploic artery$/, 'gastroduodenal artery', 'splenic artery'],
    [/^(dorsal pancreatic|great pancreatic|caudal pancreatic|inferior pancreatic) artery$/, 'splenic artery'], [/^(anterior|posterior) superior pancreaticoduodenal artery$/, 'gastroduodenal artery'],
    [/^(anterior|posterior)? ?inferior pancreaticoduodenal artery$/, 'superior mesenteric artery'], [/^(superior mesenteric artery)$/, 'abdominal aorta'], [/^inferior mesenteric artery$/, 'abdominal aorta'],
    [/^(trunk of superior mesenteric artery)$/, 'abdominal aorta'],
    [/^(ileocolic|middle colic|ileal) artery$/, 'superior mesenteric artery'], [/^colic artery$/, 'superior mesenteric artery'], [/^marginal (colic )?artery( of colon)?$/, 'superior mesenteric artery'],
    [/^(anterior cecal|posterior cecal|appendicular) artery$/, 'ileocolic artery'], [/^(sigmoid|superior rectal) artery$/, 'inferior mesenteric artery'],
    [/^renal artery$/, 'abdominal aorta'], [/^trunk of renal artery$/, 'abdominal aorta'], [/^(anterior|posterior) division of renal artery$/, 'renal artery'], [/^arcuate artery$/, 'renal artery'],
    [/^(middle suprarenal|testicular|lumbar|inferior phrenic) artery$/, 'abdominal aorta'], [/^inferior suprarenal artery$/, 'renal artery'],
    [/^common iliac artery$/, 'abdominal aorta'], [/^(internal|external) iliac artery$/, 'common iliac artery'], [/^inferior epigastric artery$/, 'external iliac artery'],
    [/^femoral artery$/, 'external iliac artery'], [/^superficial epigastric artery$/, 'femoral artery'], [/^(lateral|medial) circumflex femoral artery$/, 'deep femoral artery'], [/^descending genicular artery$/, 'femoral artery'],
    [/^popliteal artery$/, 'femoral artery'], [/^(superior|inferior)? ?(lateral|medial) genicular artery$/, 'popliteal artery'], [/^(middle genicular) artery$/, 'popliteal artery'],
    [/^(anterior|posterior) tibial artery$/, 'popliteal artery'], [/^anterior tibial recurrent artery$/, 'anterior tibial artery'], [/^dorsalis pedis artery$/, 'anterior tibial artery'],
    [/^(deep plantar|lateral tarsal|dorsal digital) artery( of foot)?$/, 'dorsalis pedis artery'], [/^(medial|lateral) plantar artery$/, 'posterior tibial artery'], [/^superficial medial plantar artery$/, 'medial plantar artery'],
    [/^plantar arch$/, 'lateral plantar artery'], [/^(plantar metatarsal|distal perforating) artery$/, 'plantar arch'],
    [/^pulmonary trunk$/, 'right ventricle'], [/^pulmonary artery$/, 'pulmonary trunk'], [/^(upper lobar|superior lingular|inferior lingular) artery$/, 'pulmonary artery'],
    [/^anterior cerebral artery$/, 'internal carotid artery'], [/^middle cerebral artery$/, 'internal carotid artery'], [/^posterior communicating artery$/, 'internal carotid artery'], [/^anterior choroidal artery$/, 'internal carotid artery'],
    [/^ophthalmic artery$/, 'internal carotid artery'], [/^anterior communicating artery$/, 'anterior cerebral artery'], [/^posterior cerebral artery$/, 'basilar artery'],
    [/^(anterior inferior cerebellar|superior cerebellar) artery$/, 'basilar artery'], [/^(posterior inferior cerebellar|anterior spinal) artery$/, 'vertebral artery'],
    [/^(pericallosal|callosomarginal|medial frontobasal|prefrontal) artery$/, 'anterior cerebral artery'],
    [/^(polar temporal|anterior temporal|lateral frontobasal|artery of (central|postcentral|precentral) sulcus|anterior parietal|posterior parietal) artery$/, 'middle cerebral artery'], [/^artery of (central|postcentral|precentral) sulcus$/, 'middle cerebral artery'],
    [/^(medial occipital|lateral occipital|splenial|posterior medial choroidal|thalamogeniculate|thalamoperforating) artery$/, 'posterior cerebral artery'],
    [/^(?:trunk of )?(right |left )?hepatic artery$/, 'hepatic artery proper'], [/^(anterior|posterior) (superior|inferior) segmental hepatic artery$/, 'right hepatic artery'], [/^(medial|lateral) (superior|inferior) segmental hepatic artery$/, 'left hepatic artery'],
    [/^pontine artery$/, 'basilar artery'], [/^(lateral|medial) (superior|inferior) genicular artery$/, 'popliteal artery'], [/^deep femoral artery$/, 'femoral artery'], [/^set of perforating arteries$/, 'deep femoral artery'],
    [/^set of common plantar digital arteries$/, 'plantar metatarsal artery'], [/^set of plantar digital arteries proper$/, 'set of common plantar digital arteries'],
    [/^anterior interventricular (branch|artery)$/, 'left coronary artery'], [/^posterior interventricular (branch|artery)$/, 'right coronary artery'], [/^coronary artery$/, 'ascending aorta'], [/^conus artery$/, 'coronary artery'], [/^branch of (.+)$/, null]
  ];
  const VEN = [
    [/^superior vena cava$/, 'right atrium'], [/^inferior vena cava$/, 'right atrium'], [/^coronary sinus$/, 'right atrium'], [/^anterior cardiac vein$/, 'right atrium'],
    [/^(great|middle|small) cardiac vein$/, 'coronary sinus'], [/^(anterior interventricular|marginal) vein$/, 'great cardiac vein'], [/^posterior vein of ventricle$/, 'coronary sinus'],
    [/^(superior|inferior) pulmonary vein$/, 'left atrium'], [/^(superior|inferior) lingular vein$/, 'superior pulmonary vein'],
    [/^brachiocephalic vein$/, 'superior vena cava'], [/^(internal jugular|subclavian|internal thoracic) vein$/, 'brachiocephalic vein'], [/^axillary vein$/, 'subclavian vein'],
    [/^(cephalic|brachial|suprascapular|subscapular|lateral thoracic|anterior circumflex humeral) vein$/, 'axillary vein'], [/^basilic vein$/, 'axillary vein'], [/^(circumflex scapular|thoracodorsal) vein$/, 'subscapular vein'],
    [/^median cubital vein$/, 'basilic vein'], [/^median antebrachial vein$/, 'basilic vein'], [/^(radial|ulnar|medial brachial) vein$/, 'brachial vein'],
    [/^deep palmar venous arch$/, 'radial vein'], [/^superficial palmar venous arch$/, 'basilic vein'], [/^(common palmar digital|palmar metacarpal) vein$/, 'superficial palmar venous arch'], [/^proper palmar digital vein of .+$/, 'common palmar digital vein'],
    [/^dorsal venous network of hand$/, 'cephalic vein'], [/^dorsal metacarpal vein$/, 'dorsal venous network of hand'],
    [/^azygos vein$/, 'superior vena cava'], [/^(hemiazygos|accessory hemiazygos|subcostal) vein$/, 'azygos vein'], [/^superior intercostal vein$/, 'azygos vein'], [/^ascending lumbar vein$/, 'azygos vein'],
    [/^(musculophrenic|superior epigastric) vein$/, 'internal thoracic vein'], [/^(lumbar|inferior phrenic|renal|suprarenal|testicular|superior phrenic) vein$/, 'inferior vena cava'], [/^(hepatic|middle hepatic) vein$/, 'inferior vena cava'],
    [/^common iliac vein$/, 'inferior vena cava'], [/^median sacral vein$/, 'common iliac vein'], [/^(external|internal) iliac vein$/, 'common iliac vein'],
    [/^(internal pudendal|obturator|superior gluteal|inferior gluteal|lateral sacral|iliolumbar) vein$/, 'internal iliac vein'], [/^inferior epigastric vein$/, 'external iliac vein'], [/^superficial epigastric vein$/, 'great saphenous vein'],
    [/^femoral vein$/, 'external iliac vein'], [/^great saphenous vein$/, 'femoral vein'], [/^small saphenous vein$/, 'popliteal vein'], [/^popliteal vein$/, 'femoral vein'], [/^(anterior tibial|posterior tibial|fibular|genicular) vein$/, 'popliteal vein'],
    [/^(deep femoral|lateral circumflex femoral|medial circumflex femoral) vein$/, 'femoral vein'], [/^dorsal venous arch of foot$/, 'great saphenous vein'], [/^plantar venous arch of foot$/, 'posterior tibial vein'], [/^plantar metatarsal vein$/, 'plantar venous arch of foot'],
    [/^(deep dorsal vein of penis)$/, 'internal pudendal vein'], [/^superficial dorsal vein of penis$/, 'great saphenous vein'],
    [/^(hepatic portal vein|portal vein|pre-hepatic portal vein|trunk of portal vein)$/, 'liver'], [/^(splenic|superior mesenteric) vein$/, 'hepatic portal vein'], [/^inferior mesenteric vein$/, 'splenic vein'], [/^gastric vein$/, 'hepatic portal vein'],
    [/^gastroepiploic vein$/, 'superior mesenteric vein', 'splenic vein'], [/^(ileocolic|ileal|middle colic|colic|pancreaticoduodenal) vein$/, 'superior mesenteric vein'], [/^(sigmoid|superior rectal) vein$/, 'inferior mesenteric vein'],
    [/^liver$/, 'hepatic vein'], [/^set of anterior intercostal veins$/, 'internal thoracic vein'], [/^set of plantar digital veins$/, 'plantar metatarsal vein'], [/^tributary of .+$/, null]
  ];
  const TERMINAL = /^(left|right) (ventricle|atrium)$/;
  const MIDLINE = /aorta|trunk|celiac|mesenteric|vena cava|azygos|portal|basilar|ventricle|atrium|coronary sinus|^liver|brachiocephalic artery|splenic|hepatic|gastroduodenal|gastric|sacral|cardiac|sinus|plantar arch|palmar arch|superficial palmar/;
  function parentOf(label, isVein, side) {
    const t = label.toLowerCase().replace(/\b(left|right)\b\s*/g, '').replace(/\s+/g, ' ').trim();
    const nl = label.toLowerCase().replace(/\s+/g, ' ').trim();
    // pulmonary segmental vessels
    if (/(segmental|lingular|basal).*(artery|vein)$/.test(t) && !/renal|hepatic|portal|ureteric|pancrea|cerebr|cardiac|colic|ileal|tributary|interventricular|pulmonary trunk/.test(t) && /^(?:(?:apical|anterior|posterior|lateral|medial|superior|inferior|first|second|lingular|basal|part) ?)+/.test(t)) {
      return isVein ? (/basal|^superior segmental/.test(t) ? 'inferior pulmonary vein' : 'superior pulmonary vein') : 'pulmonary artery';
    }
    let m = nl.match(/^branch of (.+?) to .+$/); if (m) return m[1];
    m = nl.match(/^(?:tributary|branch) of (.+)$/); if (m) return m[1];
    m = nl.match(/^(?:set of )?(.+?) (?:branch(?:es)?|tributar(?:y|ies)) (?:of|to) (.+)$/); if (m) return m[2];
    m = t.match(/^trunk of (.+)$/); if (m) return null;
    m = nl.match(/^(.+?) (?:part|segment|division) of (.+?(?:artery|vein|aorta))$/); if (m) return m[2];
    const tbl = isVein ? VEN : ART;
    for (const row of tbl) if (row[1] !== null && row[0].test(t)) return side === 'left' && row[2] ? row[2] : row[1];
    return null;
  }
  function route(name, system) {
    const isVein = system === 'venous' || /\bvein|vena|sinus\b/i.test(name);
    const side = (name.match(/\b(left|right)\b/i) || [''])[0].toLowerCase();
    const withSide = lbl => (side && !/\b(left|right)\b/i.test(lbl) && !MIDLINE.test(lbl)) ? `${side} ${lbl}` : lbl;
    const chain = [name];
    let cur = name.replace(/^trunk of /i, '');
    for (let i = 0; i < 14; i++) {
      const par = parentOf(cur, isVein, (cur.match(/\b(left|right)\b/i) || [side])[0].toLowerCase());
      if (!par) break;
      const lbl = withSide(par.replace(/^(?:the )/, ''));
      chain.push(lbl);
      if (/^(left |right )?(ventricle|atrium)$/i.test(par)) break;
      cur = lbl;
    }
    const last = chain[chain.length - 1].toLowerCase();
    if (!/ventricle|atrium/.test(last)) { if (chain.length < 2 || !/liver/.test(last)) return null; }
    const names = chain.map(cap);
    if (/^(liver)$/i.test(chain[chain.length - 1])) { /* portal route continues through the liver to the hepatic veins */ return { p: finishPortal(names), pk: 'vein' }; }
    return isVein ? { p: names, pk: 'vein' } : { p: names.reverse(), pk: 'artery' };
  }
  function finishPortal(names) { return names.concat(['Hepatic vein', 'Inferior vena cava', 'Right atrium']); }

  const TYPE_FALLBACK = {
    arterial: 'An artery of the body, carrying blood away from the heart.',
    venous: 'A vein of the body, returning blood toward the heart.',
    muscular: 'A skeletal or visceral muscle.',
    skeletal: 'A bone, cartilage or related skeletal structure.',
    nervous: 'A part of the nervous system.',
    respiratory: 'A part of the respiratory tract.',
    digestive: 'A part of the digestive system.',
    sensory: 'A sensory organ structure.',
    connective: 'A ligament, tendon or fascia.',
    cardiac: 'A part of the heart.',
    reproductive: 'A reproductive structure.',
    urinary: 'A urinary tract structure.',
    integumentary: 'A skin structure.',
    endocrine: 'An endocrine gland.',
    lymphatic: 'A lymphoid structure.'
  };

  function auto(name, system) {
    const base = name.replace(/\b(left|right)\b\s*/gi, '').replace(/\s+/g, ' ').trim();
    const side = (name.match(/\b(left|right)\b/i) || [])[1];
    let n = null;
    if (system === 'muscular') n = muscle(name, base);
    else if (system === 'skeletal') n = muscle(name, base) || bone(name, base);
    else if (system === 'arterial' || system === 'venous') n = vessel(name, base, system);
    else if (system === 'nervous') n = nerve(name, base);
    else if (system === 'cardiac') n = heart(name, base);
    if (!n) n = organ(name, base) || muscle(name, base) || nerve(name, base) || (system === 'cardiac' ? null : bone(name, base));
    if (!n) n = { generic: true, d: `${cap(name)}. ${TYPE_FALLBACK[system] || 'An anatomical structure.'}`, k: 'No detailed note yet for this part. Select the structure and use Isolate to see it in context.' };
    const out = { d: n.d, k: n.k, auto: true, generic: !!n.generic };
    if (n.a) out.a = n.a;
    if (n.n) out.n = n.n;
    if (n.c) out.c = n.c;
    if (n.extra) out.d += ' ' + n.extra;
    if (n.muscle) { out.muscle = true; out.o = n.o; out.i = n.i; out.ol = n.ol; out.act = n.act; if (!out.d) delete out.d; delete out.k; }
    if (system === 'arterial' || system === 'venous') { const r = route(name, system); if (r) { out.p = r.p; out.pk = r.pk; } }
    return out;
  }

  window.AV = window.AV || {};
  window.AV.notes = window.AV.notes || {};
  window.AV.notes.auto = auto;
})();
