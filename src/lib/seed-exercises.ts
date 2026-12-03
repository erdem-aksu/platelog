import type { SqliteDatabase } from './db';
import type { ExerciseType } from './types';

export interface SeedExerciseDefinition {
  id: string;
  title: string;
  type: ExerciseType;
  primary_muscle_group: string;
  secondary_muscle_groups: string[];
  equipment: string;
  instructions: string[];
}

export const SEED_EXERCISES: SeedExerciseDefinition[] = [
  {
    'id': 'ex_21s_bicep_curl',
    'title': '21s Bicep Curl',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_ab_scissors',
    'title': 'Ab Scissors',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_ab_wheel',
    'title': 'Ab Wheel',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'other',
    'instructions': []
  },
  {
    'id': 'ex_aerobics',
    'title': 'Aerobics',
    'type': 'duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_air_bike',
    'title': 'Air Bike',
    'type': 'duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Sırtınızın alt kısmı yere bastırılarak yere düz bir şekilde yatın. Bu egzersiz için ellerinizi başınızın yanına koymanız gerekecek. Ancak bunu yaparken boynunuzu zorlamamaya dikkat edin. Şimdi omuzlarınızı crunch pozisyonuna kaldırın.',
      'Alt bacaklarınız yere paralel olacak şekilde dizlerinizi yere dik olacak şekilde yukarı kaldırın. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Şimdi aynı anda, sağ bacakla ileri doğru tekme atarak ve sol bacağın dizini içeri çekerek yavaşça bisiklet pedalı hareketi yapın. Nefes verirken sağ dirseğinizi yana doğru çıtırdatarak sol dizinize yaklaştırın.',
      'Nefes alırken başlangıç pozisyonuna dönün.',
      'Bacaklarınızı çevirirken karşı tarafa doğru mekik çekin ve sol dirseğinizi sağ dizinize yaklaştırıp nefes verin.',
      'Her iki taraf için önerilen tüm tekrarlar tamamlanana kadar bu şekilde dönüşümlü olarak devam edin.'
    ]
  },
  {
    'id': 'ex_arnold_press_dumbbell',
    'title': 'Arnold Press (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'triceps'
    ],
    'equipment': 'dumbbell',
    'instructions': [
      'Kettlebell\'i omzunuza doğru temizleyin. Kettlebell\'i omzunuza doğru kaldırırken, kettlebell\'i bacaklarınızdan ve kalçalarınızdan uzatarak omzunuza doğru temizleyin. Avuç içi içe doğru bakmalıdır.',
      'Dümdüz ileriye bakarak, kettlebell\'i dışarı ve başınızın üzerine doğru bastırın, bileğinizi döndürerek avucunuzun hareketin üst noktasında öne bakmasını sağlayın.',
      'Kettlebell\'i avuç içi içeri bakacak şekilde başlangıç ​​pozisyonuna getirin.'
    ]
  },
  {
    'id': 'ex_around_the_world',
    'title': 'Around The World',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'upper_back',
      'shoulders',
      'lats'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_assisted_pistol_squats',
    'title': 'Assisted Pistol Squats',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_back_extension_hyperextension',
    'title': 'Back Extension (Hyperextension)',
    'type': 'reps_only',
    'primary_muscle_group': 'lower_back',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_back_extension_machine',
    'title': 'Back Extension (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'lower_back',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_back_extension_weighted_hyperextension',
    'title': 'Back Extension (Weighted Hyperextension)',
    'type': 'bodyweight_weighted',
    'primary_muscle_group': 'lower_back',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_ball_slams',
    'title': 'Ball Slams',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'other',
    'instructions': []
  },
  {
    'id': 'ex_band_pullaparts',
    'title': 'Band Pullaparts',
    'type': 'reps_only',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'upper_back'
    ],
    'equipment': 'resistance_band',
    'instructions': []
  },
  {
    'id': 'ex_battle_ropes',
    'title': 'Battle Ropes',
    'type': 'duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_bear_crawl',
    'title': 'Bear Crawl',
    'type': 'distance_duration',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_behind_the_back_curl_cable',
    'title': 'Behind the Back Curl (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_behind_the_back_wrist_curl_barbell',
    'title': 'Behind the Back Wrist Curl (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'forearms',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_belt_squat_machine',
    'title': 'Belt Squat (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_bench_dip',
    'title': 'Bench Dip',
    'type': 'reps_only',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [
      'shoulders',
      'chest'
    ],
    'equipment': 'other',
    'instructions': []
  },
  {
    'id': 'ex_bench_press_barbell',
    'title': 'Bench Press (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'triceps',
      'shoulders'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Her iki elinizde de birer dambıl olacak şekilde düz bir bench üzerine uzanın. Avuç içleriniz birbirine dönük olacak.',
      'Daha sonra, dambılları yukarı kaldırmak için uyluklarınızı kullanarak dambılları birer birer kaldırın, böylece onları omuz genişliğinde önünüzde tutabilirsiniz.',
      'Omuz genişliğine ulaştığınızda, avuçlarınız sizden uzağa bakacak şekilde bileklerinizi öne doğru çevirin. Dambıllar göğsünüzün hemen yanlarında olmalı, üst kolunuz ve ön kolunuz 90 derecelik bir açı oluşturmalıdır. Her zaman dambılların tam kontrolünü sağladığınızdan emin olun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Daha sonra nefes verirken göğsünüzü kullanarak dambılları yukarı doğru itin. Kollarınızı asansörün üst kısmına kilitleyin ve göğsünüzü sıkın, bir saniye bekleyin ve ardından yavaşça aşağı inmeye başlayın. İpucu: İdeal olarak ağırlığı indirmek, ağırlığı kaldırmaktan yaklaşık iki kat daha uzun sürmelidir.',
      'Egzersiz programınızın öngörülen tekrar sayısı kadar hareketi tekrarlayın.'
    ]
  },
  {
    'id': 'ex_bench_press_cable',
    'title': 'Bench Press (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': [
      'Her iki elinizde de birer dambıl olacak şekilde düz bir bench üzerine uzanın. Avuç içleriniz birbirine dönük olacak.',
      'Daha sonra, dambılları yukarı kaldırmak için uyluklarınızı kullanarak dambılları birer birer kaldırın, böylece onları omuz genişliğinde önünüzde tutabilirsiniz.',
      'Omuz genişliğine ulaştığınızda, avuçlarınız sizden uzağa bakacak şekilde bileklerinizi öne doğru çevirin. Dambıllar göğsünüzün hemen yanlarında olmalı, üst kolunuz ve ön kolunuz 90 derecelik bir açı oluşturmalıdır. Her zaman dambılların tam kontrolünü sağladığınızdan emin olun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Daha sonra nefes verirken göğsünüzü kullanarak dambılları yukarı doğru itin. Kollarınızı asansörün üst kısmına kilitleyin ve göğsünüzü sıkın, bir saniye bekleyin ve ardından yavaşça aşağı inmeye başlayın. İpucu: İdeal olarak ağırlığı indirmek, ağırlığı kaldırmaktan yaklaşık iki kat daha uzun sürmelidir.',
      'Egzersiz programınızın öngörülen tekrar sayısı kadar hareketi tekrarlayın.'
    ]
  },
  {
    'id': 'ex_bench_press_dumbbell',
    'title': 'Bench Press (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'triceps',
      'shoulders'
    ],
    'equipment': 'dumbbell',
    'instructions': [
      'Her iki elinizde de birer dambıl olacak şekilde düz bir bench üzerine uzanın. Avuç içleriniz birbirine dönük olacak.',
      'Daha sonra, dambılları yukarı kaldırmak için uyluklarınızı kullanarak dambılları birer birer kaldırın, böylece onları omuz genişliğinde önünüzde tutabilirsiniz.',
      'Omuz genişliğine ulaştığınızda, avuçlarınız sizden uzağa bakacak şekilde bileklerinizi öne doğru çevirin. Dambıllar göğsünüzün hemen yanlarında olmalı, üst kolunuz ve ön kolunuz 90 derecelik bir açı oluşturmalıdır. Her zaman dambılların tam kontrolünü sağladığınızdan emin olun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Daha sonra nefes verirken göğsünüzü kullanarak dambılları yukarı doğru itin. Kollarınızı asansörün üst kısmına kilitleyin ve göğsünüzü sıkın, bir saniye bekleyin ve ardından yavaşça aşağı inmeye başlayın. İpucu: İdeal olarak ağırlığı indirmek, ağırlığı kaldırmaktan yaklaşık iki kat daha uzun sürmelidir.',
      'Egzersiz programınızın öngörülen tekrar sayısı kadar hareketi tekrarlayın.'
    ]
  },
  {
    'id': 'ex_bench_press_smith_machine',
    'title': 'Bench Press (Smith Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': [
      'Her iki elinizde de birer dambıl olacak şekilde düz bir bench üzerine uzanın. Avuç içleriniz birbirine dönük olacak.',
      'Daha sonra, dambılları yukarı kaldırmak için uyluklarınızı kullanarak dambılları birer birer kaldırın, böylece onları omuz genişliğinde önünüzde tutabilirsiniz.',
      'Omuz genişliğine ulaştığınızda, avuçlarınız sizden uzağa bakacak şekilde bileklerinizi öne doğru çevirin. Dambıllar göğsünüzün hemen yanlarında olmalı, üst kolunuz ve ön kolunuz 90 derecelik bir açı oluşturmalıdır. Her zaman dambılların tam kontrolünü sağladığınızdan emin olun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Daha sonra nefes verirken göğsünüzü kullanarak dambılları yukarı doğru itin. Kollarınızı asansörün üst kısmına kilitleyin ve göğsünüzü sıkın, bir saniye bekleyin ve ardından yavaşça aşağı inmeye başlayın. İpucu: İdeal olarak ağırlığı indirmek, ağırlığı kaldırmaktan yaklaşık iki kat daha uzun sürmelidir.',
      'Egzersiz programınızın öngörülen tekrar sayısı kadar hareketi tekrarlayın.'
    ]
  },
  {
    'id': 'ex_bench_press_close_grip_barbell',
    'title': 'Bench Press - Close Grip (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [
      'chest',
      'shoulders'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_bench_press_wide_grip_barbell',
    'title': 'Bench Press - Wide Grip (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_bent_over_row_band',
    'title': 'Bent Over Row (Band)',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'resistance_band',
    'instructions': []
  },
  {
    'id': 'ex_bent_over_row_barbell',
    'title': 'Bent Over Row (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_bent_over_row_dumbbell',
    'title': 'Bent Over Row (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_bent_over_row_smith_machine',
    'title': 'Bent Over Row (Smith Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': [
      'Demirci makinesine bağlı halteri dizlerinizin yaklaşık 2 inç altına kadar bir yüksekliğe ayarlayın.',
      'Dizlerinizi hafifçe bükün ve belinizi bükerek gövdenizi öne doğru getirin, sırtınızı neredeyse yere paralel olana kadar düz tutun. İpucu: Başınızı dik tuttuğunuzdan emin olun.',
      'Şimdi halteri üstten (pronasyonlu) bir tutuş kullanarak kavrayın ve demirci makinesinin rafından kilidini açın. Daha sonra kollarınız yere ve gövdenize dik olarak uzatılırken, doğrudan önünüzde asılı kalmasına izin verin. Bu sizin başlangıç ​​pozisyonunuzdur.',
      'Gövdeyi sabit tutarken nefes verirken halteri kaldırın, dirsekleri vücuda yakın tutun ve ağırlıkları tutmak dışında ön kola herhangi bir kuvvet uygulamayın. Üst kasılmış pozisyonda sırt kaslarını sıkın ve bir saniye bekleyin.',
      'Nefes alırken ağırlığı tekrar yavaşça başlangıç ​​pozisyonuna indirin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_bicep_curl_barbell',
    'title': 'Bicep Curl (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Her iki elinizde de kol uzunluğunda birer dambıl olacak şekilde dik durun. Dirseklerinizi gövdenize yakın tutun ve avuçlarınızı öne bakana kadar döndürün. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Şimdi üst kollarınızı sabit tutarak nefes verin ve bicepslerinizi kasarken ağırlıkları kıvırın. Bisepsleriniz tamamen kasılana ve dambıllar omuz hizasına gelene kadar ağırlıkları kaldırmaya devam edin. Bicepslerinizi sıkarken kasılmış pozisyonu kısa bir süre koruyun.',
      'Daha sonra nefes alın ve dambılları yavaşça başlangıç ​​pozisyonuna indirmeye başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_bicep_curl_cable',
    'title': 'Bicep Curl (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Her iki elinizde de kol uzunluğunda birer dambıl olacak şekilde dik durun. Dirseklerinizi gövdenize yakın tutun ve avuçlarınızı öne bakana kadar döndürün. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Şimdi üst kollarınızı sabit tutarak nefes verin ve bicepslerinizi kasarken ağırlıkları kıvırın. Bisepsleriniz tamamen kasılana ve dambıllar omuz hizasına gelene kadar ağırlıkları kaldırmaya devam edin. Bicepslerinizi sıkarken kasılmış pozisyonu kısa bir süre koruyun.',
      'Daha sonra nefes alın ve dambılları yavaşça başlangıç ​​pozisyonuna indirmeye başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_bicep_curl_dumbbell',
    'title': 'Bicep Curl (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': [
      'Her iki elinizde de kol uzunluğunda birer dambıl olacak şekilde dik durun. Dirseklerinizi gövdenize yakın tutun ve avuçlarınızı öne bakana kadar döndürün. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Şimdi üst kollarınızı sabit tutarak nefes verin ve bicepslerinizi kasarken ağırlıkları kıvırın. Bisepsleriniz tamamen kasılana ve dambıllar omuz hizasına gelene kadar ağırlıkları kaldırmaya devam edin. Bicepslerinizi sıkarken kasılmış pozisyonu kısa bir süre koruyun.',
      'Daha sonra nefes alın ve dambılları yavaşça başlangıç ​​pozisyonuna indirmeye başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_bicep_curl_machine',
    'title': 'Bicep Curl (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Her iki elinizde de kol uzunluğunda birer dambıl olacak şekilde dik durun. Dirseklerinizi gövdenize yakın tutun ve avuçlarınızı öne bakana kadar döndürün. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Şimdi üst kollarınızı sabit tutarak nefes verin ve bicepslerinizi kasarken ağırlıkları kıvırın. Bisepsleriniz tamamen kasılana ve dambıllar omuz hizasına gelene kadar ağırlıkları kaldırmaya devam edin. Bicepslerinizi sıkarken kasılmış pozisyonu kısa bir süre koruyun.',
      'Daha sonra nefes alın ve dambılları yavaşça başlangıç ​​pozisyonuna indirmeye başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_bicep_curl_suspension',
    'title': 'Bicep Curl (Suspension)',
    'type': 'reps_only',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'suspension',
    'instructions': [
      'Her iki elinizde de kol uzunluğunda birer dambıl olacak şekilde dik durun. Dirseklerinizi gövdenize yakın tutun ve avuçlarınızı öne bakana kadar döndürün. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Şimdi üst kollarınızı sabit tutarak nefes verin ve bicepslerinizi kasarken ağırlıkları kıvırın. Bisepsleriniz tamamen kasılana ve dambıllar omuz hizasına gelene kadar ağırlıkları kaldırmaya devam edin. Bicepslerinizi sıkarken kasılmış pozisyonu kısa bir süre koruyun.',
      'Daha sonra nefes alın ve dambılları yavaşça başlangıç ​​pozisyonuna indirmeye başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_bicycle_crunch',
    'title': 'Bicycle Crunch',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_bicycle_crunch_raised_legs',
    'title': 'Bicycle Crunch Raised Legs',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_bird_dog',
    'title': 'Bird Dog',
    'type': 'reps_only',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'shoulders'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_box_jump',
    'title': 'Box Jump',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes',
      'calves'
    ],
    'equipment': 'other',
    'instructions': [
      'Yaklaşık bir kol uzunluğu uzaklıktaki kutuya veya platforma dönük rahat bir duruş sergileyin. Kollar yanlarda ve bacaklar hafifçe bükülmüş olmalıdır.',
      'İlk patlamaya yardımcı olmak için kolları kullanarak yukarı ve ileri zıplayın, ayaklarınızla aynı anda kutunun veya platformun üstüne inin.',
      'Derhal orijinal başlangıç ​​noktasına bırakın veya geri atlayın; daha sonra sırayı tekrarlayın.'
    ]
  },
  {
    'id': 'ex_box_squat_barbell',
    'title': 'Box Squat (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Box squat istenilen derinliğe kadar squat yapmanızı ve squat hareketinde patlayıcı güç geliştirmenizi sağlar. Arkanızda uygun yükseklikte bir kutu bulunan bir güç rafıyla başlayın. Tipik olarak sizi paralel squat pozisyonuna getirecek bir kutu yüksekliği hedeflersiniz, ancak isterseniz daha yüksek veya daha alçak antrenman yapabilirsiniz.',
      'Çubuğun altına adım atıp omuzların arkasına yerleştirerek başlayın. Kürek kemiklerinizi birbirine sıkıştırın ve dirseklerinizi öne doğru döndürerek çubuğu omuzlarınızın üzerinden bükmeye çalışın. Sırtınızın alt kısmında sıkı bir kemer oluşturarak çubuğu raftan çıkarın ve tekrar yerine oturun. Sırt, kalça kasları, addüktörler ve hamstring kaslarına daha fazla ağırlık vermek için ayaklarınızı daha geniş yerleştirin veya daha fazla dörtgen gelişimi için birbirine daha yakın yerleştirin. Başınızı öne bakacak şekilde tutun.',
      'Sırtınız, omuzlarınız ve göbeğiniz sıkıyken dizlerinizi ve kıçınızı dışarı doğru itin ve inişe başlayın. Kutunun üzerine oturuncaya kadar kalçalarınızla arkanıza yaslanın. İdeal olarak kaval kemikleriniz yere dik olmalıdır. Kutuya ulaştığınızda duraklayın ve kalça fleksörlerini gevşetin. Asla bir kutunun üzerinden atlamayın.',
      'Ağırlığı topuklarınızda tutarak, ayaklarınızı ve dizlerinizi dışarı doğru iterek, hareketi başınız ile yönlendirirken kutudan yukarıya doğru ilerleyin. Baştan ayağa sıkılığı koruyarak yukarıya doğru devam edin.'
    ]
  },
  {
    'id': 'ex_boxing',
    'title': 'Boxing',
    'type': 'duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_bulgarian_split_squat_barbell',
    'title': 'Bulgarian Split Squat (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_bulgarian_split_squat_dumbbell',
    'title': 'Bulgarian Split Squat (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_burpee',
    'title': 'Burpee',
    'type': 'reps_only',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_burpee_broad_jumps',
    'title': 'Burpee Broad Jumps',
    'type': 'distance_duration',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_burpee_over_the_bar',
    'title': 'Burpee Over the Bar',
    'type': 'reps_only',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_butterfly_pec_deck',
    'title': 'Butterfly (Pec Deck)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Sırtınız düz bir şekilde minderin üzerinde olacak şekilde makinenin üzerine oturun.',
      'Kolları tutun. İpucu: Üst kollarınız yere paralel konumlandırılmalıdır; makineyi buna göre ayarlayın. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Göğsünüzü ortasından sıkarken kolları yavaşça birbirine doğru itin. Hareketin bu kısmında nefes verin ve kasılmayı bir saniye kadar tutun.',
      'Nefes alırken göğüs kaslarınız tamamen gerilene kadar yavaşça başlangıç ​​pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_cable_core_pallof_press',
    'title': 'Cable Core Pallof Press',
    'type': 'weight_reps',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [
      'chest',
      'shoulders',
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_cable_crunch',
    'title': 'Cable Crunch',
    'type': 'weight_reps',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Halat ataşmanı içeren yüksek bir makaranın altında diz çökün.',
      'Kablo halatı ek parçasını kavrayın ve elleriniz yüzünüzün yanına gelinceye kadar halatı indirin.',
      'Kalçalarınızı hafifçe esnetin ve ağırlığın alt sırtın aşırı uzamasına izin verin. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Kalçalar sabitken, dirseklerin uylukların ortasına doğru ilerlemesi için karın kaslarınızı kasarken belinizi esnetin. Hareketin bu kısmını gerçekleştirirken nefes verin ve kasılmayı bir saniye kadar tutun.',
      'Nefes alırken yavaşça başlangıç ​​pozisyonuna dönün. İpucu: Hareket boyunca karın kaslarınızı sürekli olarak gerdiğinizden emin olun. Ayrıca, işin yükünü sırtınızın alt kısmına taşıyacak kadar ağır bir ağırlık seçmeyin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_cable_fly_crossovers',
    'title': 'Cable Fly Crossovers',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_cable_pull_through',
    'title': 'Cable Pull Through',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'lower_back'
    ],
    'equipment': 'machine',
    'instructions': [
      'Bir ip veya sap takılıyken alçak bir makaranın birkaç metre önünde durmaya başlayın. Ayaklarınız birbirinden geniş olacak şekilde kablonun üzerinde durarak yüzünüzü makineden uzağa çevirin.',
      'Harekete bacaklarınızı mümkün olduğu kadar uzatarak, kalçalarınızı bükerek başlayın. Dizlerinizi hafifçe bükülü tutun. Kollarınızı düz tutarak, dik durmak için kalça boyunca uzanın. Omuzlardan yukarıya doğru çekmekten kaçının; hareketin tamamı kalçalardan kaynaklanmalıdır.'
    ]
  },
  {
    'id': 'ex_cable_twist_down_to_up',
    'title': 'Cable Twist (Down to up)',
    'type': 'weight_reps',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_cable_twist_up_to_down',
    'title': 'Cable Twist (Up to down)',
    'type': 'weight_reps',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_calf_extension_machine',
    'title': 'Calf Extension (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'calves',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_calf_press_machine',
    'title': 'Calf Press (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'calves',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Koltuğu, başlangıç ​​pozisyonunda bacaklarınız yalnızca hafifçe bükülecek şekilde ayarlayın. Ayak parmaklarınızın topları platform üzerinde sağlam bir şekilde durmalıdır.',
      'Uygun bir ağırlık seçin ve kolları kavrayın. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Dizlerinizi uzatarak bacakları düzeltin, ağırlığı yığından zar zor kaldırın. Ayak bileğiniz tamamen bükülmüş olmalı, ayak parmaklarınız yukarı bakmalıdır. Hareketi ayak parmaklarınızın uçlarına doğru mümkün olduğu kadar aşağı doğru bastırarak gerçekleştirin.',
      'Kısa bir aradan sonra hareketi tersine çevirin ve tekrarlayın.'
    ]
  },
  {
    'id': 'ex_chest_dip',
    'title': 'Chest Dip',
    'type': 'reps_only',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_chest_dip_assisted',
    'title': 'Chest Dip (Assisted)',
    'type': 'bodyweight_assisted',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'triceps',
      'shoulders'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_chest_dip_weighted',
    'title': 'Chest Dip (Weighted)',
    'type': 'bodyweight_weighted',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'triceps',
      'shoulders'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_chest_fly_band',
    'title': 'Chest Fly (Band)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [],
    'equipment': 'resistance_band',
    'instructions': []
  },
  {
    'id': 'ex_chest_fly_dumbbell',
    'title': 'Chest Fly (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_chest_fly_machine',
    'title': 'Chest Fly (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_chest_fly_suspension',
    'title': 'Chest Fly (Suspension)',
    'type': 'reps_only',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [],
    'equipment': 'suspension',
    'instructions': []
  },
  {
    'id': 'ex_chest_press_band',
    'title': 'Chest Press (Band)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'resistance_band',
    'instructions': [
      'Ağırlığı uygun bir miktara ayarlayın ve kolları tutarak oturun. Başınız ve göğsünüz yukarıda olacak şekilde üst kollarınız vücudunuzla yaklaşık 45 derece olmalıdır. Dirsekler yaklaşık 90 dereceye kadar bükülmelidir. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Dirseğinizi uzatarak başlayın, kolları önünüzde birbirine doğru bastırın. Hareketi gerçekleştirirken kürek kemiklerinizi geri çekilmiş halde tutun.',
      'Tam uzatmada durakladıktan sonra, kabloların gerginliğini koruyarak başlangıç ​​pozisyonuna dönün.',
      'Bu hareketi aynı zamanda sırtınız pedden uzakta, eğimde veya düşüşte veya ellerinizi değiştirerek de gerçekleştirebilirsiniz.'
    ]
  },
  {
    'id': 'ex_chest_press_machine',
    'title': 'Chest Press (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': [
      'Ağırlığı uygun bir miktara ayarlayın ve kolları tutarak oturun. Başınız ve göğsünüz yukarıda olacak şekilde üst kollarınız vücudunuzla yaklaşık 45 derece olmalıdır. Dirsekler yaklaşık 90 dereceye kadar bükülmelidir. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Dirseğinizi uzatarak başlayın, kolları önünüzde birbirine doğru bastırın. Hareketi gerçekleştirirken kürek kemiklerinizi geri çekilmiş halde tutun.',
      'Tam uzatmada durakladıktan sonra, kabloların gerginliğini koruyarak başlangıç ​​pozisyonuna dönün.',
      'Bu hareketi aynı zamanda sırtınız pedden uzakta, eğimde veya düşüşte veya ellerinizi değiştirerek de gerçekleştirebilirsiniz.'
    ]
  },
  {
    'id': 'ex_chest_supported_incline_row_dumbbell',
    'title': 'Chest Supported Incline Row (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_chest_supported_reverse_fly_dumbbell',
    'title': 'Chest Supported Reverse Fly (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'upper_back'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_chest_supported_t_bar_row',
    'title': 'Chest Supported T Bar Row',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_chest_supported_y_raise_dumbbell',
    'title': 'Chest Supported Y Raise (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'upper_back'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_chin_up',
    'title': 'Chin Up',
    'type': 'reps_only',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': [
      'Barfiks barını avuçlarınız gövdenize bakacak şekilde ve omuz genişliğinden daha yakın olacak şekilde tutun.',
      'Her iki kolunuz da önünüzde uzatılmış ve barı seçilen kavrama genişliğinde tuttuğunuz için, alt sırtınızda bir eğri oluşturup göğsünüzü dışarı çıkarırken gövdenizi mümkün olduğu kadar düz tutun. Bu sizin başlangıç ​​pozisyonunuzdur. İpucu: Gövdeyi mümkün olduğu kadar düz tutmak, biceps uyarımını en üst düzeye çıkarırken sırtın etkilenmesini en aza indirir.',
      'Nefes verirken, başınız barfiks seviyesine gelene kadar gövdenizi yukarı doğru çekin. Hareketi gerçekleştirmek için biseps kaslarını kullanmaya odaklanın. Dirseklerinizi vücudunuza yakın tutun. İpucu: Uzayda hareket ederken üst gövde sabit kalmalı ve yalnızca kollar hareket etmelidir. Ön kollar barı tutmak dışında başka bir iş yapmamalıdır.',
      'Bicepsleri kasılmış pozisyonda bir saniye sıktıktan sonra gövdenizi yavaşça başlangıç ​​pozisyonuna indirin; kollarınız tamamen uzatıldığında. Hareketin bu kısmını gerçekleştirirken nefes alın.',
      'Bu hareketi belirtilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_chin_up_assisted',
    'title': 'Chin Up (Assisted)',
    'type': 'bodyweight_assisted',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': [
      'Barfiks barını avuçlarınız gövdenize bakacak şekilde ve omuz genişliğinden daha yakın olacak şekilde tutun.',
      'Her iki kolunuz da önünüzde uzatılmış ve barı seçilen kavrama genişliğinde tuttuğunuz için, alt sırtınızda bir eğri oluşturup göğsünüzü dışarı çıkarırken gövdenizi mümkün olduğu kadar düz tutun. Bu sizin başlangıç ​​pozisyonunuzdur. İpucu: Gövdeyi mümkün olduğu kadar düz tutmak, biceps uyarımını en üst düzeye çıkarırken sırtın etkilenmesini en aza indirir.',
      'Nefes verirken, başınız barfiks seviyesine gelene kadar gövdenizi yukarı doğru çekin. Hareketi gerçekleştirmek için biceps kaslarını kullanmaya odaklanın. Dirseklerinizi vücudunuza yakın tutun. İpucu: Uzayda hareket ederken üst gövde sabit kalmalı ve yalnızca kollar hareket etmelidir. Ön kollar barı tutmak dışında başka bir iş yapmamalıdır.',
      'Bicepslerinizi kasılmış pozisyonda bir saniye kadar sıktıktan sonra gövdenizi yavaşça başlangıç ​​pozisyonuna indirin; kollarınız tamamen uzatıldığında. Hareketin bu kısmını gerçekleştirirken nefes alın.',
      'Bu hareketi belirtilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_chin_up_weighted',
    'title': 'Chin Up (Weighted)',
    'type': 'bodyweight_weighted',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': [
      'Barfiks barını avuçlarınız gövdenize bakacak şekilde ve omuz genişliğinden daha yakın olacak şekilde tutun.',
      'Her iki kolunuz da önünüzde uzatılmış ve barı seçilen kavrama genişliğinde tuttuğunuz için, alt sırtınızda bir eğri oluşturup göğsünüzü dışarı çıkarırken gövdenizi mümkün olduğu kadar düz tutun. Bu sizin başlangıç ​​pozisyonunuzdur. İpucu: Gövdeyi mümkün olduğu kadar düz tutmak, biceps uyarımını en üst düzeye çıkarırken sırtın etkilenmesini en aza indirir.',
      'Nefes verirken, başınız barfiks seviyesine gelene kadar gövdenizi yukarı doğru çekin. Hareketi gerçekleştirmek için biseps kaslarını kullanmaya odaklanın. Dirseklerinizi vücudunuza yakın tutun. İpucu: Uzayda hareket ederken üst gövde sabit kalmalı ve yalnızca kollar hareket etmelidir. Ön kollar barı tutmak dışında başka bir iş yapmamalıdır.',
      'Bicepsleri kasılmış pozisyonda bir saniye sıktıktan sonra gövdenizi yavaşça başlangıç ​​pozisyonuna indirin; kollarınız tamamen uzatıldığında. Hareketin bu kısmını gerçekleştirirken nefes alın.',
      'Bu hareketi belirtilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_clamshell',
    'title': 'Clamshell',
    'type': 'reps_only',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [],
    'equipment': 'resistance_band',
    'instructions': []
  },
  {
    'id': 'ex_clap_push_ups',
    'title': 'Clap Push Ups',
    'type': 'reps_only',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'triceps',
      'shoulders'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_clean',
    'title': 'Clean',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Yerde kaval kemiğine yakın bir yerde bir halter varken, bacakların hemen dışından üstten (veya kancalı) bir tutuş yapın. Ağırlığı topuklarınıza odaklayarak, sırtınız düz, başınız öne dönük, göğsünüz yukarıda, omuzlarınız barın hemen önünde olacak şekilde kalçalarınızı indirin. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'İlk çekişe topuklarınızın arasından geçerek dizlerinizi uzatarak başlayın. Sırt açınız aynı kalmalı ve kollarınız düz kalmalıdır. Dizlerinizin üstüne doğru devam ederken ağırlığı kontrollü bir şekilde hareket ettirin.',
      'Daha sonra temizlik için ana hızlanma kaynağı olan ikinci çekme gelir. Bar uyluğun orta kısmına yaklaştığında kalçalardan uzanmaya başlayın. Sıçrama hareketinde kalçalarınızı, dizlerinizi ve ayak bileklerinizi uzatarak hızlanın ve çubuğu yukarı doğru hareket ettirmek için hızı kullanın. Ağırlığı hızlandırmak için kolları aktif olarak çekmeye gerek olmamalıdır; ikinci çekişin sonunda vücut tamamen uzatılmış, hafifçe geriye eğilmiş ve kollar hala uzatılmış halde olmalıdır.',
      'Tam uzamaya ulaşıldığında, agresif bir şekilde omuz silkerek ve dirsekler yukarı ve dışarı doğru kolları esneterek üçüncü çekişe geçin. Uzanmanın zirvesinde, kendinizi agresif bir şekilde aşağı çekin ve bunu yaparken dirseklerinizi çubuğun altında döndürün. Çubuğu, üçüncü çekişin sonunda derinliği çubuğun yüksekliğine bağlı olan ön çömelme pozisyonunda alın. Çubuk uzatılmış omuzlar üzerine kaldırılmalı, eller rahatken boğaza hafifçe değmelidir. İyileşmeye yardımcı olacak alt çömelme pozisyonuna inmeye devam edin.',
      'Gövdeyi dik ve dirsekleri yukarıda tutarak topukların üzerinden geçerek hemen iyileşin. Ayakta durma pozisyonuna gelene kadar devam edin.'
    ]
  },
  {
    'id': 'ex_clean_pull',
    'title': 'Clean Pull',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Yerde kaval kemiğine yakın bir yerde bir halter varken, bacakların hemen dışından üstten veya kancalı bir tutuş yapın. Ağırlığı topuklarınıza odaklayarak, sırtınız düz, başınız öne dönük, göğsünüz yukarıda, omuzlarınız barın hemen önünde olacak şekilde kalçalarınızı indirin. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'İlk çekişe topuklarınızın arasından geçerek dizlerinizi uzatarak başlayın. Sırt açınız aynı kalmalı, kollarınız düz ve dirsekleriniz dışarıda kalmalı. Dizlerinizin üstüne doğru devam ederken ağırlığı kontrollü bir şekilde hareket ettirin.',
      'Daha sonra temizlik için ana hızlanma kaynağı olan ikinci çekme gelir. Bar uyluğun orta kısmına yaklaştığında kalçalardan uzanmaya başlayın. Sıçrama hareketinde kalçalarınızı, dizlerinizi ve ayak bileklerinizi uzatarak hızlanın ve çubuğu yukarı doğru hareket ettirmek için hızı kullanın. Ağırlığı hızlandırmak için kolları aktif olarak çekmeye gerek olmamalıdır; ikinci çekişin sonunda vücut tamamen uzatılmış, hafifçe geriye eğilmiş ve kollar hala uzatılmış halde olmalıdır. Tam uzatma şiddetli ve ani olmalı ve uzatmayı gerekenden daha uzun süre uzatmadığınızdan emin olun.'
    ]
  },
  {
    'id': 'ex_clean_and_jerk',
    'title': 'Clean and Jerk',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Yerde kaval kemiğine yakın bir yerde bir halter varken, bacakların hemen dışından üstten veya kancalı bir tutuş yapın. Ağırlığı topuklarınıza odaklayarak, sırtınız düz, başınız öne dönük, göğsünüz yukarıda, omuzlarınız barın hemen önünde olacak şekilde kalçalarınızı indirin. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'İlk çekişe topuklarınızın arasından geçerek dizlerinizi uzatarak başlayın. Sırt açınız aynı kalmalı ve kollarınız düz kalmalıdır. Dizlerinizin üstüne doğru devam ederken ağırlığı kontrollü bir şekilde hareket ettirin.',
      'Daha sonra temizlik için ana hızlanma kaynağı olan ikinci çekme gelir. Bar uyluğun orta kısmına yaklaştığında kalçalardan uzanmaya başlayın. Sıçrama hareketinde kalçalarınızı, dizlerinizi ve ayak bileklerinizi uzatarak hızlanın ve çubuğu yukarı doğru hareket ettirmek için hızı kullanın. Ağırlığı hızlandırmak için kolları aktif olarak çekmeye gerek olmamalıdır; ikinci çekişin sonunda vücut tamamen uzatılmış, hafifçe geriye eğilmiş ve kollar hala uzatılmış halde olmalıdır.',
      'Tam uzamaya ulaşıldığında, agresif bir şekilde omuz silkerek ve dirsekler yukarı ve dışarı doğru kolları esneterek üçüncü çekişe geçin. Uzanmanın zirvesinde, kendinizi agresif bir şekilde aşağı çekin ve bunu yaparken dirseklerinizi çubuğun altında döndürün. Çubuğu, üçüncü çekişin sonunda derinliği çubuğun yüksekliğine bağlı olan ön çömelme pozisyonunda alın. Çubuk uzatılmış omuzlar üzerine kaldırılmalı, eller rahatken boğaza hafifçe değmelidir. İyileşmeye yardımcı olacak alt çömelme pozisyonuna inmeye devam edin.',
      'Gövdeyi dik ve dirsekleri yukarıda tutarak topukların üzerinden geçerek hemen iyileşin. Ayakta durma pozisyonuna gelene kadar devam edin.',
      'İkinci aşama, yükün kaldırılmasını sağlayan sarsıntıdır. Ağırlık omuzların ön tarafında olacak şekilde ayakta durun, dalma ile başlayın. Ayaklarınız doğrudan kalçalarınızın altında olacak şekilde, kalçalarınızı geriye doğru hareket ettirmeden dizlerinizi esnetin. Sadece hafifçe aşağı inin ve mümkün olduğu kadar güçlü bir şekilde yönü tersine çevirin.',
      'Topukların üzerinden geçerek mümkün olduğunca fazla hız ve kuvvet yaratın ve bar omuzlardan ayrılırken başınızı yoldan çektiğinizden emin olun.',
      'Ayakların yerden ayrıldığı bu anda, ayakların mümkün olduğu kadar hızlı bir şekilde karşılama pozisyonuna getirilmesi gerekir. Kısa bir süre içinde ayaklar aktif olarak platforma doğru ilerlemez, sporcunun çıtayı yukarı itme çabası onları aşağıya doğru itecektir. Ayaklar bir ayak önde, bir ayak arkada olacak şekilde ayrılmalıdır. Çubuğu kollarınız başınızın üstünde kilitlenmiş halde alın. Ayakta durma pozisyonuna dönün.'
    ]
  },
  {
    'id': 'ex_clean_and_press',
    'title': 'Clean and Press',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Dizler kolların içinde olacak şekilde omuz genişliğinde bir duruş düşünün. Şimdi sırtınızı düz tutarken dizlerinizi ve kalçalarınızı bükün, böylece barı kollar tamamen uzatılmış ve omuz genişliğinden biraz daha geniş olan pronasyonlu bir kavrama ile kavrayabilirsiniz. Dirsekleri yanlara doğru yönlendirin. Bar kaval kemiğine yakın olmalıdır. Omuzlarınızı barın üzerine veya biraz ilerisine konumlandırın. Düz bir sırt duruşu oluşturun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Dizlerinizi uzatarak çubuğu çekmeye başlayın. Sırtınızın açısını sabit tutarak kalçalarınızı ileri doğru hareket ettirin ve omuzlarınızı aynı oranda kaldırın; Barı vücudunuza yakın tutarak düz bir şekilde yukarı kaldırmaya devam edin.',
      'Bar dizinizi geçerken, atlama hareketine benzer şekilde ayak bileklerinizi, dizlerinizi ve kalçalarınızı kuvvetli bir şekilde uzatın. Bunu yaparken, barı ellerinizle yönlendirmeye devam edin, omuzlarınızı silkin ve hareketinizden gelen ivmeyi kullanarak barı mümkün olduğu kadar yükseğe çekin. Bar vücudunuza yakın hareket etmeli ve dirseklerinizi dışarıda tutmalısınız.',
      'Maksimum yükseklikte ayaklarınız yerden kalkmalı ve kendinizi barın altına çekmeye başlamalısınız. Bunun mekaniği kullanılan ağırlığa bağlı olarak biraz değişebilir. Kendinizi barın altına çekerken çömelme pozisyonuna inmelisiniz.',
      'Çubuk terminal yüksekliğine ulaştığında dirseklerinizi çubuğun etrafında ve altında döndürün. Gövdeyi dik tutarak ve çubuğun ağırlığını absorbe etmek için kalçaları ve dizleri bükerek çubuğu omuzların ön kısmına doğru kaldırın.',
      'Barı temiz pozisyonda tutarak tam yükseklikte durun.',
      'Nefes verirken ayaklarınızı hareket ettirmeden barı başınızın üstüne doğru bastırın. Çubuğu kontrollü bir şekilde indirin.'
    ]
  },
  {
    'id': 'ex_climbing',
    'title': 'Climbing',
    'type': 'duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_concentration_curl',
    'title': 'Concentration Curl',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_cross_body_hammer_curl',
    'title': 'Cross Body Hammer Curl',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'dumbbell',
    'instructions': [
      'Her iki elinizde birer dambıl ile dik durun. Elleriniz avuçlarınız içeri bakacak şekilde yanlarınızda olmalıdır.',
      'Avuç içlerinizi içe doğru tutarak ve kolunuzu bükmeden, nefes verirken sağ kolunuzun dambılını sol omzunuza doğru kıvırın. Dambılın üst kısmını omzunuza dokundurun ve kasılmayı bir saniye kadar tutun.',
      'Nefes alırken dambılı aynı yol boyunca yavaşça indirin ve ardından aynı hareketi sol kol için tekrarlayın.',
      'Her kol için önerilen sayıda tekrar gerçekleştirilinceye kadar bu şekilde dönüşümlü olarak devam edin.'
    ]
  },
  {
    'id': 'ex_crunch',
    'title': 'Crunch',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Halat ataşmanı içeren yüksek bir makaranın altında diz çökün.',
      'Kablo halatı ek parçasını kavrayın ve elleriniz yüzünüzün yanına gelinceye kadar halatı indirin.',
      'Kalçalarınızı hafifçe esnetin ve ağırlığın alt sırtın aşırı uzamasına izin verin. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Kalçalar sabitken, dirseklerin uylukların ortasına doğru ilerlemesi için karın kaslarınızı kasarken belinizi esnetin. Hareketin bu kısmını gerçekleştirirken nefes verin ve kasılmayı bir saniye kadar tutun.',
      'Nefes alırken yavaşça başlangıç ​​pozisyonuna dönün. İpucu: Hareket boyunca karın kaslarınızı sürekli olarak gerdiğinizden emin olun. Ayrıca, işin yükünü sırtınızın alt kısmına taşıyacak kadar ağır bir ağırlık seçmeyin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_crunch_machine',
    'title': 'Crunch (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Halat ataşmanı içeren yüksek bir makaranın altında diz çökün.',
      'Kablo halatı ek parçasını kavrayın ve elleriniz yüzünüzün yanına gelinceye kadar halatı indirin.',
      'Kalçalarınızı hafifçe esnetin ve ağırlığın alt sırtın aşırı uzamasına izin verin. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Kalçalar sabitken, dirseklerin uylukların ortasına doğru ilerlemesi için karın kaslarınızı kasarken belinizi esnetin. Hareketin bu kısmını gerçekleştirirken nefes verin ve kasılmayı bir saniye kadar tutun.',
      'Nefes alırken yavaşça başlangıç ​​pozisyonuna dönün. İpucu: Hareket boyunca karın kaslarınızı sürekli olarak gerdiğinizden emin olun. Ayrıca, işin yükünü sırtınızın alt kısmına taşıyacak kadar ağır bir ağırlık seçmeyin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_crunch_weighted',
    'title': 'Crunch (Weighted)',
    'type': 'bodyweight_weighted',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Halat ataşmanı içeren yüksek bir makaranın altında diz çökün.',
      'Kablo halatı ek parçasını kavrayın ve elleriniz yüzünüzün yanına gelinceye kadar halatı indirin.',
      'Kalçalarınızı hafifçe esnetin ve ağırlığın alt sırtın aşırı uzamasına izin verin. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Kalçalar sabitken, dirseklerin uylukların ortasına doğru ilerlemesi için karın kaslarınızı kasarken belinizi esnetin. Hareketin bu kısmını gerçekleştirirken nefes verin ve kasılmayı bir saniye kadar tutun.',
      'Nefes alırken yavaşça başlangıç ​​pozisyonuna dönün. İpucu: Hareket boyunca karın kaslarınızı sürekli olarak gerdiğinizden emin olun. Ayrıca, işin yükünü sırtınızın alt kısmına taşıyacak kadar ağır bir ağırlık seçmeyin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_curtsy_lunge_dumbbell',
    'title': 'Curtsy Lunge (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings',
      'adductors'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_cycling',
    'title': 'Cycling',
    'type': 'distance_duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_dead_bug',
    'title': 'Dead Bug',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Elleriniz tavana doğru uzatılmış halde sırtüstü uzanmaya başlayın.',
      'Ayaklarınızı, dizlerinizi ve kalçalarınızı 90 dereceye kadar getirin.',
      'Göğüs kafenizi aşağıya indirmek için sert bir şekilde nefes verin ve sırtınızı yere yaslayın, pelvisinizi yukarı doğru döndürün ve kalça kaslarınızı sıkın. Hareket boyunca bu pozisyonu koruyun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Bir bacağınızı uzatarak, dizinizi ve kalçanızı düzleştirerek bacağınızı yerden hemen yukarıya çıkararak egzersizi başlatın.',
      'Hareketi yaparken belinizin ve leğen kemiğinizin pozisyonunu koruyun, çünkü sırtınız kavislenmek isteyecektir.',
      'Sıkı durun ve çalışma bacağınızı başlangıç ​​pozisyonuna getirin.',
      'Set tamamlanana kadar dönüşümlü olarak karşı tarafta tekrarlayın.'
    ]
  },
  {
    'id': 'ex_dead_hang',
    'title': 'Dead Hang',
    'type': 'duration',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'forearms'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_deadlift_band',
    'title': 'Deadlift (Band)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps',
      'lower_back',
      'upper_back',
      'lats',
      'traps'
    ],
    'equipment': 'resistance_band',
    'instructions': [
      'Yüklü bir halterin önünde durun.',
      'Sırtınızı mümkün olduğu kadar düz tutarak dizlerinizi bükün, öne doğru eğilin ve orta (omuz genişliği) bir üst kavrama kullanarak çubuğu kavrayın. Bu egzersizin başlangıç ​​pozisyonu olacaktır. İpucu: Bu tutuşla çubuğu tutmakta zorlanıyorsanız, tutuşunuzu değiştirin veya bilek kayışları kullanın.',
      'Çubuğu tutarken bacaklarınızla iterek kaldırmaya başlayın ve aynı anda nefes verirken gövdenizi dik konuma getirin. Dik pozisyonda göğsünüzü dışarı çıkarın ve kürek kemiklerinizi geriye doğru getirerek sırtınızı kasın. Ordudaki askerlerin hazıroldayken nasıl göründüklerini düşünün.',
      'Dizlerinizi bükerken aynı anda gövdeyi belden öne doğru eğerek sırtınızı düz tutarak başlangıç ​​pozisyonuna dönün. Bardaki ağırlıklar yere değdiğinde başlangıç ​​pozisyonuna dönersiniz ve başka bir tekrar yapmaya hazır olursunuz.',
      'Programda belirtilen sayıda tekrar yapın.'
    ]
  },
  {
    'id': 'ex_deadlift_barbell',
    'title': 'Deadlift (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps',
      'lower_back',
      'upper_back',
      'lats',
      'traps'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Yüklü bir halterin önünde durun.',
      'Sırtınızı mümkün olduğu kadar düz tutarak dizlerinizi bükün, öne doğru eğilin ve orta (omuz genişliği) bir üst kavrama kullanarak çubuğu kavrayın. Bu egzersizin başlangıç ​​pozisyonu olacaktır. İpucu: Bu tutuşla çubuğu tutmakta zorlanıyorsanız, tutuşunuzu değiştirin veya bilek kayışları kullanın.',
      'Çubuğu tutarken bacaklarınızla iterek kaldırmaya başlayın ve aynı anda nefes verirken gövdenizi dik konuma getirin. Dik pozisyonda göğsünüzü dışarı çıkarın ve kürek kemiklerinizi geriye doğru getirerek sırtınızı kasın. Ordudaki askerlerin hazıroldayken nasıl göründüklerini düşünün.',
      'Dizlerinizi bükerken aynı anda gövdeyi belden öne doğru eğerek sırtınızı düz tutarak başlangıç ​​pozisyonuna dönün. Bardaki ağırlıklar yere değdiğinde başlangıç ​​pozisyonuna dönersiniz ve başka bir tekrar yapmaya hazır olursunuz.',
      'Programda belirtilen sayıda tekrar yapın.'
    ]
  },
  {
    'id': 'ex_deadlift_dumbbell',
    'title': 'Deadlift (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps',
      'lower_back',
      'upper_back',
      'lats',
      'traps'
    ],
    'equipment': 'dumbbell',
    'instructions': [
      'Yüklü bir halterin önünde durun.',
      'Sırtınızı mümkün olduğu kadar düz tutarak dizlerinizi bükün, öne doğru eğilin ve orta (omuz genişliği) bir üst kavrama kullanarak çubuğu kavrayın. Bu egzersizin başlangıç ​​pozisyonu olacaktır. İpucu: Bu tutuşla çubuğu tutmakta zorlanıyorsanız, tutuşunuzu değiştirin veya bilek kayışları kullanın.',
      'Çubuğu tutarken bacaklarınızla iterek kaldırmaya başlayın ve aynı anda nefes verirken gövdenizi dik konuma getirin. Dik pozisyonda göğsünüzü dışarı çıkarın ve kürek kemiklerinizi geriye doğru getirerek sırtınızı kasın. Ordudaki askerlerin hazıroldayken nasıl göründüklerini düşünün.',
      'Dizlerinizi bükerken aynı anda gövdeyi belden öne doğru eğerek sırtınızı düz tutarak başlangıç ​​pozisyonuna dönün. Bardaki ağırlıklar yere değdiğinde başlangıç ​​pozisyonuna dönersiniz ve başka bir tekrar yapmaya hazır olursunuz.',
      'Programda belirtilen sayıda tekrar yapın.'
    ]
  },
  {
    'id': 'ex_deadlift_smith_machine',
    'title': 'Deadlift (Smith Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps',
      'lower_back',
      'upper_back',
      'lats',
      'traps'
    ],
    'equipment': 'machine',
    'instructions': [
      'Yüklü bir halterin önünde durun.',
      'Sırtınızı mümkün olduğu kadar düz tutarak dizlerinizi bükün, öne doğru eğilin ve orta (omuz genişliği) bir üst kavrama kullanarak çubuğu kavrayın. Bu egzersizin başlangıç ​​pozisyonu olacaktır. İpucu: Bu tutuşla çubuğu tutmakta zorlanıyorsanız, tutuşunuzu değiştirin veya bilek kayışları kullanın.',
      'Çubuğu tutarken bacaklarınızla iterek kaldırmaya başlayın ve aynı anda nefes verirken gövdenizi dik konuma getirin. Dik pozisyonda göğsünüzü dışarı çıkarın ve kürek kemiklerinizi geriye doğru getirerek sırtınızı kasın. Ordudaki askerlerin hazıroldayken nasıl göründüklerini düşünün.',
      'Dizlerinizi bükerken aynı anda gövdeyi belden öne doğru eğerek sırtınızı düz tutarak başlangıç ​​pozisyonuna dönün. Bardaki ağırlıklar yere değdiğinde başlangıç ​​pozisyonuna dönersiniz ve başka bir tekrar yapmaya hazır olursunuz.',
      'Programda belirtilen sayıda tekrar yapın.'
    ]
  },
  {
    'id': 'ex_deadlift_trap_bar',
    'title': 'Deadlift (Trap bar)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps',
      'lower_back',
      'upper_back',
      'lats',
      'traps'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Yüklü bir halterin önünde durun.',
      'Sırtınızı mümkün olduğu kadar düz tutarak dizlerinizi bükün, öne doğru eğilin ve orta (omuz genişliği) bir üst kavrama kullanarak çubuğu kavrayın. Bu egzersizin başlangıç ​​pozisyonu olacaktır. İpucu: Bu tutuşla çubuğu tutmakta zorlanıyorsanız, tutuşunuzu değiştirin veya bilek kayışları kullanın.',
      'Çubuğu tutarken bacaklarınızla iterek kaldırmaya başlayın ve aynı anda nefes verirken gövdenizi dik konuma getirin. Dik pozisyonda göğsünüzü dışarı çıkarın ve kürek kemiklerinizi geriye doğru getirerek sırtınızı kasın. Ordudaki askerlerin hazıroldayken nasıl göründüklerini düşünün.',
      'Dizlerinizi bükerken aynı anda gövdeyi belden öne doğru eğerek sırtınızı düz tutarak başlangıç ​​pozisyonuna dönün. Bardaki ağırlıklar yere değdiğinde başlangıç ​​pozisyonuna dönersiniz ve başka bir tekrar yapmaya hazır olursunuz.',
      'Programda belirtilen sayıda tekrar yapın.'
    ]
  },
  {
    'id': 'ex_deadlift_high_pull',
    'title': 'Deadlift High Pull',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_decline_bench_press_barbell',
    'title': 'Decline Bench Press (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_decline_bench_press_dumbbell',
    'title': 'Decline Bench Press (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_decline_bench_press_machine',
    'title': 'Decline Bench Press (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_decline_bench_press_smith_machine',
    'title': 'Decline Bench Press (Smith Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_decline_chest_fly_dumbbell',
    'title': 'Decline Chest Fly (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_decline_crunch',
    'title': 'Decline Crunch',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Bacaklarınızı düşüş bankının ucuna sabitleyin ve uzanın.',
      'Şimdi dirseklerinizi içerde tutarak ellerinizi başınızın her iki yanına hafifçe koyun. İpucu: Parmaklarınızı başınızın arkasında kilitlemeyin.',
      'Karın kaslarınızı daha iyi izole etmek için sırtınızın küçük kısmını benchte aşağı doğru iterken omuzlarınızı kaldırmaya başlayın.',
      'Karın kaslarınızı kasıp nefes verirken alt sırtınızı mümkün olduğu kadar sert bir şekilde aşağı doğru itmeye devam edin. Omuzlarınız benchten yalnızca 4 inç kadar çıkmalı ve belinizin alt kısmı benchin üzerinde kalmalıdır. Hareketin zirvesinde karın kaslarınızı sert bir şekilde kasın ve kasılmayı bir saniye kadar sürdürün. İpucu: Yavaş, kontrollü harekete odaklanın; momentumu kullanarak kendinizi kandırmayın.',
      'Bir saniyelik kasılmanın ardından nefes alırken yavaşça tekrar başlangıç ​​pozisyonuna inmeye başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_decline_crunch_weighted',
    'title': 'Decline Crunch (Weighted)',
    'type': 'bodyweight_weighted',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Bacaklarınızı düşüş bankının ucuna sabitleyin ve uzanın.',
      'Şimdi dirseklerinizi içerde tutarak ellerinizi başınızın her iki yanına hafifçe koyun. İpucu: Parmaklarınızı başınızın arkasında kilitlemeyin.',
      'Karın kaslarınızı daha iyi izole etmek için sırtınızın küçük kısmını benchte aşağı doğru iterken omuzlarınızı kaldırmaya başlayın.',
      'Karın kaslarınızı kasıp nefes verirken alt sırtınızı mümkün olduğu kadar sert bir şekilde aşağı doğru itmeye devam edin. Omuzlarınız benchten yalnızca 4 inç kadar çıkmalı ve belinizin alt kısmı benchin üzerinde kalmalıdır. Hareketin zirvesinde karın kaslarınızı sert bir şekilde kasın ve kasılmayı bir saniye kadar sürdürün. İpucu: Yavaş, kontrollü harekete odaklanın; momentumu kullanarak kendinizi kandırmayın.',
      'Bir saniyelik kasılmanın ardından nefes alırken yavaşça tekrar başlangıç ​​pozisyonuna inmeye başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_decline_push_up',
    'title': 'Decline Push Up',
    'type': 'reps_only',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'other',
    'instructions': [
      'Yüzüstü yere yatın ve gövdenizi kol uzunluğunda tutarken ellerinizi yaklaşık 36 inç aralıklarla yerleştirin. Ayaklarınızı bir kutuya veya banka doğru hareket ettirin. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Daha sonra nefes alırken göğsünüz neredeyse yere değene kadar kendinizi aşağı doğru indirin.',
      'Şimdi nefes verin ve göğsünüzü sıkarken üst vücudunuzu başlangıç ​​pozisyonuna doğru bastırın.',
      'Üst kasılma pozisyonunda kısa bir duraklamanın ardından, ihtiyaç duyduğunuz sayıda tekrar için kendinizi tekrar aşağı doğru indirmeye başlayabilirsiniz.'
    ]
  },
  {
    'id': 'ex_diamond_push_up',
    'title': 'Diamond Push Up',
    'type': 'reps_only',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [
      'chest',
      'shoulders'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_downward_dog',
    'title': 'Downward Dog',
    'type': 'reps_only',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_drag_curl',
    'title': 'Drag Curl',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Halteri sırt üstü tutuşla (avuç içleriniz öne bakacak şekilde) kavrayın ve dirseklerinizi gövdenize ve sırtınıza yaklaştırın. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Nefes verirken, dirseklerinizi arkada tutarak çubuğu yukarı doğru kıvırın ve çubuğu gövdenizle temas halinde tutarak "yukarı doğru sürükleyin". İpucu: Gördüğünüz gibi dirseklerinizi yanlarınıza sabitlemeyeceksiniz, bunun yerine onları geri getireceksiniz. Ayrıca omuzlarınızı kaldırmayın.',
      'Çubuğu her zaman gövdeyle temas halinde tutarak yavaşça başlangıç ​​​​pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_dragon_flag',
    'title': 'Dragon Flag',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_dragonfly',
    'title': 'Dragonfly',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_dumbbell_row',
    'title': 'Dumbbell Row',
    'type': 'weight_reps',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_dumbbell_snatch',
    'title': 'Dumbbell Snatch',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': [
      'Halter ayak parmakları ile ayağın geri kalanı arasındaki bağlantının hemen üzerinde olacak şekilde ayaklarınızı omuz genişliğinde bir duruşa yerleştirin.',
      'Avuç içleriniz aşağıya bakacak şekilde, dizlerinizi bükün ve sırtınızı düz tutarak, omuz genişliğinden daha geniş bir kavrama kullanarak çubuğu kavrayın. Kalçalarınızı aşağı indirin ve sanki bir sandalyeye oturacakmış gibi vücudunuzun düştüğünden emin olun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Ayaklarınızla zemini hareketli bir platformmuş gibi itmeye başlayın ve aynı anda halteri bacaklarınıza yakın tutarak kaldırmaya başlayın.',
      'Bar uyluklarınızın ortasına ulaştığında bacaklarınızla zemini itin ve patlayıcı bir hareketle vücudunuzu tam ekstansiyona kadar kaldırın.',
      'Dirseklerinizi yana doğru kaldırırken ve mümkün olduğu kadar uzun süre çubuğun üzerinde tutarken, çubuğu yukarı kaldırırken omuzlarınızı omuz silkme hareketiyle geriye doğru kaldırın.',
      'Şimdi çok hızlı ama güçlü bir hareketle, vücudunuzu kontrol edilebilecek kadar yüksek bir noktaya ulaştığında halterin altına sokmanız ve kollarınızı kilitlerken ve çömelme pozisyonu alırken halteri başınızın üstünde tutarken düşmeniz gerekir.',
      'Kaldırmayı bitirmek için çömelme pozisyonundan yükselerek hareketi sonlandırın. Kaldırmanın sonunda her iki ayak aynı hizada olmalı ve halteri başınızın üzerinde tutacak şekilde kollar tamamen uzatılmış olmalıdır.'
    ]
  },
  {
    'id': 'ex_dumbbell_squeeze_press',
    'title': 'Dumbbell Squeeze Press',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_dumbbell_step_up',
    'title': 'Dumbbell Step Up',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_ez_bar_biceps_curl',
    'title': 'EZ Bar Biceps Curl',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_elbow_to_knee',
    'title': 'Elbow to Knee',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Yere yatın, sağ bacağınızı bükülmüş sol dizinizin üzerinden geçirin. Kürek kemikleriniz yerde olacak şekilde ellerinizi başınızın arkasında birleştirin. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Hareketi, omurganızı esneterek ve sol dirseğinizi sağ dizinize getirecek şekilde gövdenizi döndürerek gerçekleştirin.',
      'Başlangıç ​​pozisyonuna dönün ve taraf değiştirmeden önce hareketi istediğiniz tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_elliptical_trainer',
    'title': 'Elliptical Trainer',
    'type': 'distance_duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Başlamak için eliptik bisikletin üzerine çıkın ve menüden istediğiniz seçeneği seçin. Çoğu eliptik bisikletin manuel ayarı vardır veya çalıştırılacak bir program seçebilirsiniz. Genellikle egzersiz sırasında yakılan kalori miktarını tahmin etmek için yaşınızı ve kilonuzu girebilirsiniz. Antrenmanın yoğunluğunu değiştirmek için yükseklik ayarlanabilir.',
      'Tutma yerleri, uygun yoğunlukta kalmanıza yardımcı olmak amacıyla kalp atış hızınızı izlemek için kullanılabilir.'
    ]
  },
  {
    'id': 'ex_face_pull',
    'title': 'Face Pull',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'biceps'
    ],
    'equipment': 'machine',
    'instructions': [
      'Bir ip veya çift kulp takılı yüksek bir makaraya dönük olarak, ellerinizi ayırarak ağırlığı doğrudan yüzünüze doğru çekin. Üst kollarınızı yere paralel tutun.'
    ]
  },
  {
    'id': 'ex_farmers_walk',
    'title': 'Farmers Walk',
    'type': 'short_distance_weight',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'other',
    'instructions': []
  },
  {
    'id': 'ex_feet_up_bench_press_barbell',
    'title': 'Feet Up Bench Press (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_fire_hydrants',
    'title': 'Fire Hydrants',
    'type': 'reps_only',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_floor_press_barbell',
    'title': 'Floor Press (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'barbell',
    'instructions': [
      'J-kancalarını, çubuğun taşınması için uygun yükseklikte olacak şekilde ayarlayın. Başınız bir güç rafının ucuna yakın olacak şekilde yerde yatmaya başlayın. Kürek kemiklerinizi bir arada tutmak; çubuğu kancalardan çekin.',
      'Çubuğu göğsünüzün alt kısmına veya üst karnınıza doğru indirin, çubuğu sıkın ve bunu yaparken ayırmaya çalışın. Hareket boyunca dirseklerinizi kıvırdığınızdan emin olun. Üst kolunuz yere temas edene kadar çubuğu indirin ve ağırlığın çarpmasını veya sıçramasını önleyerek duraklayın.',
      'Çubuğu, bileklerinizi ve dirseklerinizi aynı hizada tutarak, çubuğu mümkün olduğu kadar hızlı bir şekilde yukarı doğru bastırın.'
    ]
  },
  {
    'id': 'ex_floor_press_dumbbell',
    'title': 'Floor Press (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'dumbbell',
    'instructions': [
      'J-kancalarını, çubuğun taşınması için uygun yükseklikte olacak şekilde ayarlayın. Başınız bir güç rafının ucuna yakın olacak şekilde yerde yatmaya başlayın. Kürek kemiklerinizi bir arada tutmak; çubuğu kancalardan çekin.',
      'Çubuğu göğsünüzün alt kısmına veya üst karnınıza doğru indirin, çubuğu sıkın ve bunu yaparken ayırmaya çalışın. Hareket boyunca dirseklerinizi kıvırdığınızdan emin olun. Üst kolunuz yere temas edene kadar çubuğu indirin ve ağırlığın çarpmasını veya sıçramasını önleyerek duraklayın.',
      'Çubuğu, bileklerinizi ve dirseklerinizi aynı hizada tutarak, çubuğu mümkün olduğu kadar hızlı bir şekilde yukarı doğru bastırın.'
    ]
  },
  {
    'id': 'ex_floor_triceps_dip',
    'title': 'Floor Triceps Dip',
    'type': 'reps_only',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [
      'shoulders'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_flutter_kicks',
    'title': 'Flutter Kicks',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Düz bir bankta, kalçalarınız bankın kenarında olacak şekilde yüzüstü uzanın, bacaklar düz, ayak parmakları yerden yüksekte ve kollar bankın üstünde ön kenara tutunacak şekilde uzanın.',
      'Kalça kaslarınızı ve diz arkası kaslarınızı sıkın ve bacaklarınızı kalça hizasına gelene kadar düzeltin. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Sol bacağınızı sağ bacağınızdan daha yükseğe kaldırarak harekete başlayın.',
      'Daha sonra sağ bacağınızı kaldırırken sol bacağınızı indirin.',
      'Her bacak için önerilen sayıda tekrar yapana kadar bu şekilde (sanki suda hızlı vuruş yapıyormuşsunuz gibi) dönüşümlü olarak devam edin. Her zaman kontrollü bir hareket yaptığınızdan emin olun. İpucu: Bu hareketi yaparken normal nefes alacaksınız.'
    ]
  },
  {
    'id': 'ex_frog_jumps',
    'title': 'Frog Jumps',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings',
      'calves'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_frog_pumps_dumbbell',
    'title': 'Frog Pumps (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_front_lever_hold',
    'title': 'Front Lever Hold',
    'type': 'duration',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_front_lever_raise',
    'title': 'Front Lever Raise',
    'type': 'reps_only',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_front_raise_band',
    'title': 'Front Raise (Band)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [],
    'equipment': 'resistance_band',
    'instructions': []
  },
  {
    'id': 'ex_front_raise_barbell',
    'title': 'Front Raise (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_front_raise_cable',
    'title': 'Front Raise (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_front_raise_dumbbell',
    'title': 'Front Raise (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_front_raise_suspension',
    'title': 'Front Raise (Suspension)',
    'type': 'reps_only',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [],
    'equipment': 'suspension',
    'instructions': []
  },
  {
    'id': 'ex_front_squat',
    'title': 'Front Squat',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Başlamak için önce barı omuz seviyesinin biraz altına bir rafa yerleştirin. Çubuğu deltoidlerin üstüne koyun, köprücük kemiklerine doğru itin ve hafifçe boğazınıza dokundurun. Elleriniz temiz bir tutuşta olmalı, yerinde kalmasına yardımcı olmak için çubuğa yalnızca parmaklarınızla dokunmalısınız.',
      'Önce bacaklarınızla iterek ve aynı zamanda gövdenizi düzleştirerek barı raftan kaldırın. Raftan uzaklaşın ve ayak parmaklarınız hafifçe işaret edecek şekilde bacaklarınızı omuz genişliğinde orta bir duruş kullanarak konumlandırın. Başınızı ve dirseklerinizi daima yukarıda tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Dizlerinizi bükün, bacaklarınızın arasına oturun. Hamstringleriniz baldırlarınızın üzerine gelene kadar aşağı doğru devam edin. Çömelirken dizlerinizi dışarı itmek için kaçıran kaslarınızı bilinçli olarak kullanarak dizlerinizi ayaklarınızla aynı hizada tutun.',
      'Bacaklarınızı tekrar düzleştirip başlangıç ​​pozisyonuna dönerken zemini esas olarak topuğunuzla veya ayağınızın ortasıyla iterek nefes verirken çubuğu kaldırmaya başlayın.'
    ]
  },
  {
    'id': 'ex_full_squat',
    'title': 'Full Squat',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Bu egzersiz, güvenlik amacıyla en iyi şekilde bir squat rack\'in içinde gerçekleştirilir. Başlamak için önce barı omuz seviyesinin hemen üzerindeki bir rafa yerleştirin. Doğru yükseklik seçilip bar yüklendikten sonra, barın altına girin ve omuzlarınızın arkasını (boynunuzun biraz altına) barın üzerine yerleştirin.',
      'Her iki taraftaki kollarınızı kullanarak çubuğu tutun ve önce bacaklarınızla iterek ve aynı zamanda gövdenizi düzleştirerek raftan kaldırın.',
      'Raftan uzaklaşın ve ayak parmaklarınız hafifçe işaret edecek şekilde bacaklarınızı omuz genişliğinde orta bir duruş kullanarak konumlandırın. Başınızı her zaman dik tutun ve sırtınızı düz tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Başınız yukarıdayken düz bir duruş sergilerken dizlerinizi bükerek ve kalçalarınızla geriye doğru oturarak çubuğu yavaşça indirmeye başlayın. Hamstringleriniz baldırlarınızın üzerine gelene kadar aşağı doğru devam edin. Hareketin bu kısmını gerçekleştirirken nefes alın.',
      'Bacaklarınızı düzleştirirken ve başlangıç ​​pozisyonuna geri dönmek için kalçalarınızı uzatırken topuğunuzla veya ayağınızın ortasıyla zemini iterek nefes verirken çubuğu kaldırmaya başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_glute_bridge',
    'title': 'Glute Bridge',
    'type': 'reps_only',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps'
    ],
    'equipment': 'none',
    'instructions': [
      'Bacaklarınızın üzerinde yüklü bir halterle yere oturarak başlayın. Yağ çubuğu kullanmak veya çubuğun üzerine bir ped koymak, bu egzersizin neden olduğu rahatsızlığı büyük ölçüde azaltabilir. Barı doğrudan kalçalarınızın üzerine gelecek şekilde yuvarlayın ve yere düz bir şekilde uzanın.',
      'Harekete topuklarınızla ilerleyerek, kalçalarınızı bar boyunca dikey olarak uzatarak başlayın. Ağırlığınız sırtınızın üst kısmı ve ayaklarınızın topukları tarafından desteklenmelidir.',
      'Mümkün olduğu kadar uzatın, ardından başlangıç ​​pozisyonuna dönmek için hareketi tersten yapın.'
    ]
  },
  {
    'id': 'ex_glute_bridge_barbell',
    'title': 'Glute Bridge (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'adductors',
      'quadriceps'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Bacaklarınızın üzerinde yüklü bir halterle yere oturarak başlayın. Yağ çubuğu kullanmak veya çubuğun üzerine bir ped koymak, bu egzersizin neden olduğu rahatsızlığı büyük ölçüde azaltabilir. Barı doğrudan kalçalarınızın üzerine gelecek şekilde yuvarlayın ve yere düz bir şekilde uzanın.',
      'Harekete topuklarınızla ilerleyerek, kalçalarınızı bar boyunca dikey olarak uzatarak başlayın. Ağırlığınız sırtınızın üst kısmı ve ayaklarınızın topukları tarafından desteklenmelidir.',
      'Mümkün olduğu kadar uzatın, ardından başlangıç ​​pozisyonuna dönmek için hareketi tersten yapın.'
    ]
  },
  {
    'id': 'ex_glute_ham_raise',
    'title': 'Glute Ham Raise',
    'type': 'reps_only',
    'primary_muscle_group': 'hamstrings',
    'secondary_muscle_groups': [
      'glutes'
    ],
    'equipment': 'machine',
    'instructions': [
      'Ekipmanı vücudunuza uyacak şekilde ayarlayarak başlayın. Yüzüstü yatarken ayaklarınızı silindirlerin arasındaki taban plakasına yerleştirin. Dizleriniz yastığın hemen arkasında olmalıdır.',
      'Hareketin alt kısmından başlayın. Harekete dizlerinizi bükerek başlarken sırtınızı kavisli tutun. Bunu yaparken ayak parmaklarınızı ayak plakasına doğru sürün. Üst vücudunuzu düz tutun ve vücudunuz dik olana kadar devam edin.',
      'İnişinizi kontrol altında tutarak başlangıç ​​pozisyonuna dönün.'
    ]
  },
  {
    'id': 'ex_glute_kickback_machine',
    'title': 'Glute Kickback (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings'
    ],
    'equipment': 'machine',
    'instructions': [
      'Yere veya egzersiz minderine diz çökün ve diz çökmüş şınav pozisyonuna geçmek için kollarınız omuz genişliğinde aralıklı olacak şekilde kollarınız önünüzde uzatılmış (gövdeye dik) olacak şekilde belinizi bükün. Başınız ileriye dönük olmalı ve dizlerin bükülmesi diz arkası kirişleri ile baldırlar arasında 90 derecelik bir açı oluşturmalıdır. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Nefes verirken, 90 derecelik açıyı koruyarak sağ bacağınızı diz arkası kirişleri sırtınız ile aynı hizaya gelene kadar kaldırın. Bu hareket boyunca kalça kaslarınızı kasın ve kasılmayı bir saniye kadar üst noktada tutun. İpucu: Hareketin sonunda üst bacak yere paralel, baldır ise yere dik olmalıdır.',
      'Nefes alırken başlangıç ​​pozisyonuna dönün ve şimdi sol bacakla tekrarlayın.',
      'Önerilen tüm tekrarlar gerçekleştirilene kadar bacak değiştirmeye devam edin.'
    ]
  },
  {
    'id': 'ex_glute_kickback_on_floor',
    'title': 'Glute Kickback on Floor',
    'type': 'reps_only',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_goblet_squat',
    'title': 'Goblet Squat',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'dumbbell',
    'instructions': [
      'Hafif bir kettlebell\'i boynuzlarından göğsünüze yakın tutarak ayakta durun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Diz arkası kaslarınız baldırlarınızın üzerine gelinceye kadar bacaklarınızın arasına çömelin. Göğsünüzü ve başınızı dik, sırtınızı düz tutun.',
      'Alt pozisyonda duraklayın ve dirseklerinizi kullanarak dizlerinizi dışarı doğru itin. Başlangıç ​​pozisyonuna dönün ve hareketi 10-20 tekrar kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_good_morning_barbell',
    'title': 'Good Morning (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'hamstrings',
    'secondary_muscle_groups': [
      'glutes',
      'lower_back',
      'upper_back',
      'lats'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Omuz yüksekliğinde bir raf üzerinde bir çubukla başlayın. Çubuğu omuzlarınızın üstüne değil, power squat yapar gibi omuzlarınızın arkasına doğru kaldırın. Sırtınızı sıkı tutun, kürek kemiklerinizi birbirine sıkıştırın ve dizlerinizi hafifçe bükün. Raftan geri çekilin.',
      'Kalçalarınızı bükerek başlayın, paralele doğru eğilirken onları geriye doğru hareket ettirin. Sırtınızı kavisli ve servikal omurganızı uygun hizada tutun.',
      'Kalça kaslarınız ve diz arkası kaslarınızla kalçalarınızı uzatarak hareketi tersine çevirin. Başlangıç ​​pozisyonuna dönene kadar devam edin.'
    ]
  },
  {
    'id': 'ex_gorilla_row_kettlebell',
    'title': 'Gorilla Row (Kettlebell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'kettlebell',
    'instructions': []
  },
  {
    'id': 'ex_hiit',
    'title': 'HIIT',
    'type': 'duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_hack_squat',
    'title': 'Hack Squat',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Gövdenizin arkasını makinenin arka yastığına yerleştirin ve omuzlarınızı sağlanan omuz yastıklarının altına asın.',
      'Ayak parmaklarınız hafifçe işaret edecek şekilde omuz genişliğinde orta bir duruş kullanarak bacaklarınızı platformda konumlandırın. İpucu: Başınızı her zaman dik tutun ve sırtınızı da her zaman ped üzerinde tutun.',
      'Kollarınızı makinenin yan tutamaklarına yerleştirin ve güvenlik çubuklarını serbest bırakın (çoğu tasarımda bu, yan tutamakların öne bakan konumdan çapraz konuma getirilmesiyle yapılır).',
      'Şimdi dizlerinizi kilitlemeden bacaklarınızı düzeltin. Bu sizin başlangıç ​​pozisyonunuz olacaktır. (Not: Bu tartışmanın amaçları doğrultusunda, genel gelişimi hedefleyen yukarıda açıklanan orta duruşu kullanacağız; ancak ayak konumlandırma bölümünde açıklanan üç duruştan herhangi birini seçebilirsiniz).',
      'Başınız yukarıda olacak şekilde düz bir duruş sergilerken (her zaman yastığa sırtınız dönük) dizlerinizi bükerek üniteyi yavaşça indirmeye başlayın. Üst bacak ile baldırlar arasındaki açı 90 dereceden biraz daha az olana kadar (üst bacakların yere paralel olduğu nokta) aşağı doğru devam edin. Hareketin bu kısmını gerçekleştirirken nefes alın. İpucu: Egzersizi doğru yaptıysanız, dizlerin ön kısmı, ayak parmakları öne dik olacak şekilde hayali bir düz çizgi yapmalıdır. Dizleriniz bu hayali çizgiyi geçiyorsa (eğer ayak parmaklarınızı geçiyorsa) dizinize aşırı baskı uyguluyorsunuz ve egzersiz yanlış yapılmış demektir.',
      'Bacaklarınızı tekrar düzleştirirken ve başlangıç ​​pozisyonuna geri dönerken, esas olarak ayağınızın topuğuyla zemini iterek, nefes verirken üniteyi kaldırmaya başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_hack_squat_machine',
    'title': 'Hack Squat (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'machine',
    'instructions': [
      'Gövdenizin arkasını makinenin arka yastığına yerleştirin ve omuzlarınızı sağlanan omuz yastıklarının altına asın.',
      'Ayak parmaklarınız hafifçe işaret edecek şekilde omuz genişliğinde orta bir duruş kullanarak bacaklarınızı platformda konumlandırın. İpucu: Başınızı her zaman dik tutun ve sırtınızı da her zaman ped üzerinde tutun.',
      'Kollarınızı makinenin yan tutamaklarına yerleştirin ve güvenlik çubuklarını serbest bırakın (çoğu tasarımda bu, yan tutamakların öne bakan konumdan çapraz konuma getirilmesiyle yapılır).',
      'Şimdi dizlerinizi kilitlemeden bacaklarınızı düzeltin. Bu sizin başlangıç ​​pozisyonunuz olacaktır. (Not: Bu tartışmanın amaçları doğrultusunda, genel gelişimi hedefleyen yukarıda açıklanan orta duruşu kullanacağız; ancak ayak konumlandırma bölümünde açıklanan üç duruştan herhangi birini seçebilirsiniz).',
      'Başınız yukarıda olacak şekilde düz bir duruş sergilerken (her zaman yastığa sırtınız dönük) dizlerinizi bükerek üniteyi yavaşça indirmeye başlayın. Üst bacak ile baldırlar arasındaki açı 90 dereceden biraz daha az olana kadar (üst bacakların yere paralel olduğu nokta) aşağı doğru devam edin. Hareketin bu kısmını gerçekleştirirken nefes alın. İpucu: Egzersizi doğru yaptıysanız, dizlerin ön kısmı, ayak parmakları öne dik olacak şekilde hayali bir düz çizgi yapmalıdır. Dizleriniz bu hayali çizgiyi geçiyorsa (eğer ayak parmaklarınızı geçiyorsa) dizinize aşırı baskı uyguluyorsunuz ve egzersiz yanlış yapılmış demektir.',
      'Bacaklarınızı tekrar düzleştirirken ve başlangıç ​​pozisyonuna geri dönerken, esas olarak ayağınızın topuğuyla zemini iterek, nefes verirken üniteyi kaldırmaya başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_hammer_curl_band',
    'title': 'Hammer Curl (Band)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'resistance_band',
    'instructions': []
  },
  {
    'id': 'ex_hammer_curl_cable',
    'title': 'Hammer Curl (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_hammer_curl_dumbbell',
    'title': 'Hammer Curl (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_handstand_hold',
    'title': 'Handstand Hold',
    'type': 'duration',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_handstand_push_up',
    'title': 'Handstand Push Up',
    'type': 'reps_only',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'chest',
      'triceps'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_hang_clean',
    'title': 'Hang Clean',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Bar, uyluğun orta pozisyonunda asılı olacak şekilde, omuz genişliğinde, çift üstten veya kancalı tutuşla başlayın. Sırtınız düz olmalı ve hafifçe öne eğilmelidir.',
      'Ağırlığı yukarı doğru çekerek kalçalarınızı, dizlerinizi ve ayak bileklerinizi agresif bir şekilde uzatarak başlayın. Bunu yaparken omuzlarınızı kulaklarınıza doğru silkin.',
      'Gövdeyi dik ve dirsekleri yukarıda tutarak topukların üzerinden geçerek hemen iyileşin. Ayakta durma pozisyonuna gelene kadar devam edin.'
    ]
  },
  {
    'id': 'ex_hang_snatch',
    'title': 'Hang Snatch',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Çubuğu geniş bir tutuşla, üstten veya kancalı bir tutuşla başlayın. Ayaklar, ayaklar dışarı dönük şekilde doğrudan kalçaların altında olmalıdır. Dizleriniz hafifçe bükülmeli ve gövde öne doğru eğilmelidir. Omurga tamamen uzatılmış ve baş öne doğru bakmalıdır. Bar kalça hizasında olmalıdır. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Agresif bir şekilde bacaklar ve kalçalar boyunca uzanın. Maksimum ekstansiyonda omuzlarınızı silkin ve dirseklerin yana doğru bükülmesine izin verin.',
      'Ayaklarınızı kabul pozisyonuna getirirken, barı başınızın üzerine kaldırırken kendinizi kuvvetli bir şekilde barın altına çekin. Çubuğu vücudunuz mümkün olduğu kadar aşağıda ve kollarınız tamamen yukarı doğru uzatılmış şekilde alın.',
      'Ağırlık yüküyle ayakta durma pozisyonuna dönün. Ağırlığı kontrol altında yere vererek takip edin.'
    ]
  },
  {
    'id': 'ex_hanging_knee_raise',
    'title': 'Hanging Knee Raise',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_hanging_leg_raise',
    'title': 'Hanging Leg Raise',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'none',
    'instructions': [
      'Geniş bir tutuş veya orta bir tutuş kullanarak, her iki kol da üstünüzde kol uzunluğunda uzatılmış şekilde bir barfiks barından asın. Bacaklar düz ve pelvis hafifçe geriye doğru yuvarlanmış olmalıdır. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Gövde bacaklarla 90 derecelik bir açı yapana kadar bacaklarınızı kaldırın. Bu hareketi yaparken nefes verin ve kasılmayı bir saniye kadar tutun.',
      'Nefes alırken yavaşça başlangıç pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_heel_taps',
    'title': 'Heel Taps',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_hex_press_dumbbell',
    'title': 'Hex Press (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_high_knee_skips',
    'title': 'High Knee Skips',
    'type': 'reps_only',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_high_knees',
    'title': 'High Knees',
    'type': 'reps_only',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_hiking',
    'title': 'Hiking',
    'type': 'distance_duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_hip_abduction_cable',
    'title': 'Hip Abduction (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'abductors',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_hip_abduction_machine',
    'title': 'Hip Abduction (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'abductors',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_hip_adduction_cable',
    'title': 'Hip Adduction (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'adductors',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Alçak bir makaranın önünde, bir bacağınız makaranın yanında ve diğeri uzakta olacak şekilde öne bakacak şekilde durun.',
      'Ayak bileği manşetini kabloya ve ayrıca kasnağın yanındaki bacağın ayak bileğine takın.',
      'Şimdi geniş bir duruşla yığından dışarı çıkın ve makara sisteminin çubuğunu kavrayın.',
      'Ayak bileği manşeti olmayan ayağın (uzaktaki ayak) üzerinde durun ve manşetli bacağın alçak makaraya doğru çekilmesine izin verin. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Şimdi kalçayı kaçırmak için iç uylukları kullanarak, ayak bileği manşeti uzaktaki bacağın önünde olacak şekilde bacağını hareket ettirerek hareketi gerçekleştirin. Hareketin bu bölümünde nefes verin.',
      'Nefes alırken yavaşça başlangıç pozisyonuna dönün.',
      'Önerilen sayıda tekrar yapın ve ardından aynı hareketi diğer bacakla tekrarlayın.'
    ]
  },
  {
    'id': 'ex_hip_adduction_machine',
    'title': 'Hip Adduction (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'adductors',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Alçak bir makaranın önünde, bir bacağınız makaranın yanında ve diğeri uzakta olacak şekilde öne bakacak şekilde durun.',
      'Ayak bileği manşetini kabloya ve ayrıca kasnağın yanındaki bacağın ayak bileğine takın.',
      'Şimdi geniş bir duruşla yığından dışarı çıkın ve makara sisteminin çubuğunu kavrayın.',
      'Ayak bileği manşeti olmayan ayağın (uzaktaki ayak) üzerinde durun ve manşetli bacağın alçak makaraya doğru çekilmesine izin verin. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Şimdi kalçayı kaçırmak için iç uylukları kullanarak, ayak bileği manşeti uzaktaki bacağın önünde olacak şekilde bacağını hareket ettirerek hareketi gerçekleştirin. Hareketin bu bölümünde nefes verin.',
      'Nefes alırken yavaşça başlangıç pozisyonuna dönün.',
      'Önerilen sayıda tekrar yapın ve ardından aynı hareketi diğer bacakla tekrarlayın.'
    ]
  },
  {
    'id': 'ex_hip_thrust',
    'title': 'Hip Thrust',
    'type': 'reps_only',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps'
    ],
    'equipment': 'none',
    'instructions': [
      'Doğrudan arkanızda bir bank olacak şekilde yere oturarak başlayın. Bacaklarınızın üzerine yüklü bir halter koyun. Yağ çubuğu kullanmak veya çubuğun üzerine bir ped koymak, bu egzersizin neden olduğu rahatsızlığı büyük ölçüde azaltabilir.',
      'Çubuğu doğrudan kalçalarınızın üzerinde olacak şekilde yuvarlayın ve kürek kemikleriniz üst tarafa yakın olacak şekilde bench\'e yaslanın.',
      'Harekete ayaklarınızın arasından geçerek, kalçalarınızı bar boyunca dikey olarak uzatarak başlayın. Ağırlığınız kürek kemikleriniz ve ayaklarınız tarafından desteklenmelidir. Mümkün olduğu kadar uzatın, ardından başlangıç ​​pozisyonuna dönmek için hareketi tersten yapın.'
    ]
  },
  {
    'id': 'ex_hip_thrust_barbell',
    'title': 'Hip Thrust (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps',
      'adductors'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Doğrudan arkanızda bir bank olacak şekilde yere oturarak başlayın. Bacaklarınızın üzerine yüklü bir halter koyun. Yağ çubuğu kullanmak veya çubuğun üzerine bir ped koymak, bu egzersizin neden olduğu rahatsızlığı büyük ölçüde azaltabilir.',
      'Çubuğu doğrudan kalçalarınızın üzerinde olacak şekilde yuvarlayın ve kürek kemikleriniz üst tarafa yakın olacak şekilde bench\'e yaslanın.',
      'Harekete ayaklarınızın arasından geçerek, kalçalarınızı bar boyunca dikey olarak uzatarak başlayın. Ağırlığınız kürek kemikleriniz ve ayaklarınız tarafından desteklenmelidir. Mümkün olduğu kadar uzatın, ardından başlangıç ​​pozisyonuna dönmek için hareketi tersten yapın.'
    ]
  },
  {
    'id': 'ex_hip_thrust_dumbbell',
    'title': 'Hip Thrust (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps',
      'adductors'
    ],
    'equipment': 'dumbbell',
    'instructions': [
      'Doğrudan arkanızda bir bank olacak şekilde yere oturarak başlayın. Bacaklarınızın üzerine yüklü bir halter koyun. Yağ çubuğu kullanmak veya çubuğun üzerine bir ped koymak, bu egzersizin neden olduğu rahatsızlığı büyük ölçüde azaltabilir.',
      'Çubuğu doğrudan kalçalarınızın üzerinde olacak şekilde yuvarlayın ve kürek kemikleriniz üst tarafa yakın olacak şekilde bench\'e yaslanın.',
      'Harekete ayaklarınızın arasından geçerek, kalçalarınızı bar boyunca dikey olarak uzatarak başlayın. Ağırlığınız kürek kemikleriniz ve ayaklarınız tarafından desteklenmelidir. Mümkün olduğu kadar uzatın, ardından başlangıç ​​pozisyonuna dönmek için hareketi tersten yapın.'
    ]
  },
  {
    'id': 'ex_hip_thrust_machine',
    'title': 'Hip Thrust (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps',
      'adductors'
    ],
    'equipment': 'machine',
    'instructions': [
      'Doğrudan arkanızda bir bank olacak şekilde yere oturarak başlayın. Bacaklarınızın üzerine yüklü bir halter koyun. Yağ çubuğu kullanmak veya çubuğun üzerine bir ped koymak, bu egzersizin neden olduğu rahatsızlığı büyük ölçüde azaltabilir.',
      'Çubuğu doğrudan kalçalarınızın üzerinde olacak şekilde yuvarlayın ve kürek kemikleriniz üst tarafa yakın olacak şekilde bench\'e yaslanın.',
      'Harekete ayaklarınızın arasından geçerek, kalçalarınızı bar boyunca dikey olarak uzatarak başlayın. Ağırlığınız kürek kemikleriniz ve ayaklarınız tarafından desteklenmelidir. Mümkün olduğu kadar uzatın, ardından başlangıç ​​pozisyonuna dönmek için hareketi tersten yapın.'
    ]
  },
  {
    'id': 'ex_hip_thrust_smith_machine',
    'title': 'Hip Thrust (Smith Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps',
      'adductors'
    ],
    'equipment': 'machine',
    'instructions': [
      'Doğrudan arkanızda bir bank olacak şekilde yere oturarak başlayın. Bacaklarınızın üzerine yüklü bir halter koyun. Yağ çubuğu kullanmak veya çubuğun üzerine bir ped koymak, bu egzersizin neden olduğu rahatsızlığı büyük ölçüde azaltabilir.',
      'Çubuğu doğrudan kalçalarınızın üzerinde olacak şekilde yuvarlayın ve kürek kemikleriniz üst tarafa yakın olacak şekilde bench\'e yaslanın.',
      'Harekete ayaklarınızın arasından geçerek, kalçalarınızı bar boyunca dikey olarak uzatarak başlayın. Ağırlığınız kürek kemikleriniz ve ayaklarınız tarafından desteklenmelidir. Mümkün olduğu kadar uzatın, ardından başlangıç ​​pozisyonuna dönmek için hareketi tersten yapın.'
    ]
  },
  {
    'id': 'ex_hollow_rock',
    'title': 'Hollow Rock',
    'type': 'duration',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_incline_bench_press_barbell',
    'title': 'Incline Bench Press (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'triceps',
      'shoulders'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_incline_bench_press_dumbbell',
    'title': 'Incline Bench Press (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'triceps',
      'shoulders'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_incline_bench_press_smith_machine',
    'title': 'Incline Bench Press (Smith Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': [
      'Demirci makinesinin altına eğimli bir tezgah yerleştirin. Halteri uzanırken ulaşabileceğiniz bir yüksekliğe yerleştirin ve kollarınız neredeyse tamamen uzatılmış olsun. İhtiyacınız olan ağırlığı seçtikten sonra eğimli sehpaya uzanın ve üst göğsünüzün halterle aynı hizada olduğundan emin olun. Omuz genişliğinden daha geniş olan pronasyonlu bir kavrama (avuç içleri öne doğru) kullanarak, çubuğu raftan çıkarın ve kollarınız kilitliyken düz bir şekilde üzerinizde tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Nefes alırken üst göğsünüzdeki çubuğu hissedene kadar yavaşça aşağı inin.',
      'İkinci bir duraklamanın ardından nefes vererek barı başlangıç ​​pozisyonuna getirin ve göğüs kaslarınızı kullanarak barı itin. Kollarınızı kasılmış pozisyonda kilitleyin, bir saniye bekleyin ve ardından tekrar yavaşça aşağıya inmeye başlayın. İpucu: Aşağı inmek, yukarı çıkmaktan en az iki kat daha uzun sürmelidir.',
      'Belirtilen tekrar sayısı kadar hareketi tekrarlayın.',
      'İşiniz bittiğinde çubuğu tekrar rafa yerleştirin.'
    ]
  },
  {
    'id': 'ex_incline_chest_fly_dumbbell',
    'title': 'Incline Chest Fly (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_incline_chest_press_machine',
    'title': 'Incline Chest Press (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_incline_push_ups',
    'title': 'Incline Push Ups',
    'type': 'reps_only',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_inverted_row',
    'title': 'Inverted Row',
    'type': 'reps_only',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': [
      'Bir barı rafa yaklaşık bel yüksekliğine kadar yerleştirin. Demirci makinesini de kullanabilirsiniz.',
      'Barı omuz genişliğinden daha geniş bir şekilde kavrayın ve kendinizi barın altına sarkacak şekilde konumlandırın. Kollarınız tamamen uzatılmış haldeyken vücudunuz düz olmalı ve topuklarınız yerde olmalıdır. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Dirseğinizi bükerek başlayın ve göğsünüzü bara doğru çekin. Hareketi yaparken kürek kemiklerinizi geri çekin.',
      'Hareketin en üst noktasında duraklayın ve başlangıç ​​pozisyonuna dönün.',
      'İstenilen sayıda tekrar için tekrarlayın.'
    ]
  },
  {
    'id': 'ex_iso_lateral_chest_press_machine',
    'title': 'Iso-Lateral Chest Press (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_iso_lateral_high_row_machine',
    'title': 'Iso-Lateral High Row (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_iso_lateral_low_row',
    'title': 'Iso-Lateral Low Row',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_iso_lateral_row_machine',
    'title': 'Iso-Lateral Row (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_jm_press_barbell',
    'title': 'JM Press (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [
      'chest',
      'shoulders'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Egzersize, yakın tutuşlu bench press ile aynı şekilde başlayın. Dirsekleriniz içeride olacak şekilde kol uzunluğunda (tamamen uzatılmış) bir halter tutarken düz bir bankta uzanacaksınız. Ancak kolların gövdeye dik olması yerine, çubuğun üst göğsün üzerinde doğrudan bir çizgiye yerleştirildiğinden emin olun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Şimdi tam uzatılmış pozisyondan başlayarak, sanki yatar pozisyonda triceps ekstansiyonu yapıyormuş gibi çubuğu aşağı indirin. Bu hareketi yaparken nefes alın. Yarı noktaya ulaştığınızda, üst kollarınızı gövdenize dik olana kadar bacaklarınıza doğru hareket ettirerek çubuğun yaklaşık bir inç geriye yuvarlanmasını sağlayın. İpucu: Üst kollarınızı öne doğru getirirken dirseklerdeki kıvrımı sabit tutun.',
      'Nefes verirken, yakın tutuşlu bench press yapmak için trisepsi kullanarak çubuğu yukarı doğru bastırın.',
      'Şimdi başlangıç ​​pozisyonuna dönün ve baştan başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_jack_knife_suspension',
    'title': 'Jack Knife (Suspension)',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'suspension',
    'instructions': []
  },
  {
    'id': 'ex_jackknife_sit_up',
    'title': 'Jackknife Sit Up',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Sırt üstü yere (veya egzersiz minderine) uzanın, kollarınız başınızın arkasına doğru uzatılmış ve bacaklarınız da uzatılmış olsun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Nefes verirken belinizi bükün ve aynı anda bacaklarınızı ve kollarınızı çakı pozisyonunda buluşacak şekilde kaldırın. İpucu: Bacaklar yerden yaklaşık 35-45 derecelik bir açıyla uzatılıp kaldırılmalı, kollar uzatılmış ve bacaklarınıza paralel olmalıdır. Üst gövde yerden yukarıda olmalıdır.',
      'Nefes alırken kollarınızı ve bacaklarınızı başlangıç ​​pozisyonuna indirin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_jump_rope',
    'title': 'Jump Rope',
    'type': 'duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'other',
    'instructions': []
  },
  {
    'id': 'ex_jump_shrug',
    'title': 'Jump Shrug',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_jump_squat',
    'title': 'Jump Squat',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes',
      'calves'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_jumping_jack',
    'title': 'Jumping Jack',
    'type': 'reps_only',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_jumping_lunge',
    'title': 'Jumping Lunge',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes',
      'calves'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_kettlebell_around_the_world',
    'title': 'Kettlebell Around the World',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'traps',
      'chest',
      'abdominals'
    ],
    'equipment': 'kettlebell',
    'instructions': []
  },
  {
    'id': 'ex_kettlebell_clean',
    'title': 'Kettlebell Clean',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'kettlebell',
    'instructions': [
      'Yerde kaval kemiğine yakın bir yerde bir halter varken, bacakların hemen dışından üstten (veya kancalı) bir tutuş yapın. Ağırlığı topuklarınıza odaklayarak, sırtınız düz, başınız öne dönük, göğsünüz yukarıda, omuzlarınız barın hemen önünde olacak şekilde kalçalarınızı indirin. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'İlk çekişe topuklarınızın arasından geçerek dizlerinizi uzatarak başlayın. Sırt açınız aynı kalmalı ve kollarınız düz kalmalıdır. Dizlerinizin üstüne doğru devam ederken ağırlığı kontrollü bir şekilde hareket ettirin.',
      'Daha sonra temizlik için ana hızlanma kaynağı olan ikinci çekme gelir. Bar uyluğun orta kısmına yaklaştığında kalçalardan uzanmaya başlayın. Sıçrama hareketinde kalçalarınızı, dizlerinizi ve ayak bileklerinizi uzatarak hızlanın ve çubuğu yukarı doğru hareket ettirmek için hızı kullanın. Ağırlığı hızlandırmak için kolları aktif olarak çekmeye gerek olmamalıdır; ikinci çekişin sonunda vücut tamamen uzatılmış, hafifçe geriye eğilmiş ve kollar hala uzatılmış halde olmalıdır.',
      'Tam uzamaya ulaşıldığında, agresif bir şekilde omuz silkerek ve dirsekler yukarı ve dışarı doğru kolları esneterek üçüncü çekişe geçin. Uzanmanın zirvesinde, kendinizi agresif bir şekilde aşağı çekin ve bunu yaparken dirseklerinizi çubuğun altında döndürün. Çubuğu, üçüncü çekişin sonunda derinliği çubuğun yüksekliğine bağlı olan ön çömelme pozisyonunda alın. Çubuk uzatılmış omuzlar üzerine kaldırılmalı, eller rahatken boğaza hafifçe değmelidir. İyileşmeye yardımcı olacak alt çömelme pozisyonuna inmeye devam edin.',
      'Gövdeyi dik ve dirsekleri yukarıda tutarak topukların üzerinden geçerek hemen iyileşin. Ayakta durma pozisyonuna gelene kadar devam edin.'
    ]
  },
  {
    'id': 'ex_kettlebell_curl',
    'title': 'Kettlebell Curl',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'kettlebell',
    'instructions': [
      'Halterinizi omuz genişliğinde tutarak gövdenizi dik tutun. Avuç içi öne doğru bakmalı ve dirsekler gövdeye yakın olmalıdır. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Üst kolları sabit tutarken ağırlıkları öne doğru kıvırın ve nefes verirken bicepslerinizi kasın. İpucu: Yalnızca ön kollar hareket etmelidir.',
      'Bisepsleriniz tamamen kasılana ve bar omuz hizasına gelene kadar harekete devam edin. Kasılmış pozisyonu bir saniye basılı tutun ve bicepsleri sertçe sıkın.',
      'Nefes alırken barı yavaşça başlangıç pozisyonuna getirmeye başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_kettlebell_goblet_squat',
    'title': 'Kettlebell Goblet Squat',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'kettlebell',
    'instructions': [
      'Hafif bir kettlebell\'i boynuzlarından göğsünüze yakın tutarak ayakta durun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Diz arkası kaslarınız baldırlarınızın üzerine gelinceye kadar bacaklarınızın arasına çömelin. Göğsünüzü ve başınızı dik, sırtınızı düz tutun.',
      'Alt pozisyonda duraklayın ve dirseklerinizi kullanarak dizlerinizi dışarı doğru itin. Başlangıç ​​pozisyonuna dönün ve hareketi 10-20 tekrar kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_kettlebell_halo',
    'title': 'Kettlebell Halo',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'traps',
      'upper_back'
    ],
    'equipment': 'kettlebell',
    'instructions': [
      'Ayaklarınız kalça genişliğinde açık olacak şekilde dik durun. Kettlebell\'i baş aşağı, boynuzlarından tutun, zil ellerinizin üzerinde ve göğsünüze yakın olsun. Göğüs kafesinizin aşağıda kalması için karın kaslarınızı sıkın ve kalça kaslarınızı sıkın. Bu sizin başlangıç ​​pozisyonunuzdur.',
      'Dirseklerinizi başınıza yakın tutarak kettlebell\'i bir kulağınızın üzerinden yukarıya ve başınızın arkasına doğru hareket ettirin.',
      'Daireyi karşı kulağın üzerinden geçerek devam ettirin ve göğsünüzün önündeki başlangıç ​​pozisyonuna geri dönün, zilin vücudunuza yakın geçmesine izin verin.',
      'Belirtilen sayıda daireyi bir yönde tamamlayın, ardından aynı sayıyı ters yönde tekrarlayın.',
      'Yavaş hareket edin ve başınızı, kalçalarınızı ve belinizi sabit tutun. Sırtınızın alt kısmı kavisliyse ya da zil başınızdan uzaklaşıyorsa daha hafif bir ağırlık kullanın.'
    ]
  },
  {
    'id': 'ex_kettlebell_high_pull',
    'title': 'Kettlebell High Pull',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [
      'traps'
    ],
    'equipment': 'kettlebell',
    'instructions': []
  },
  {
    'id': 'ex_kettlebell_shoulder_press',
    'title': 'Kettlebell Shoulder Press',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'triceps'
    ],
    'equipment': 'kettlebell',
    'instructions': [
      'Bir çömelme rafında sırt destekli bir bankta oturun. Halterinizi başınızın hemen üzerinde bir yüksekliğe konumlandırın. Halteri pronasyonlu bir tutuşla (avuç içleri öne bakacak şekilde) kavrayın.',
      'Doğru kavrama genişliğine sahip halteri aldığınızda, kollarınızı kilitleyerek halteri başınızın üzerine kaldırın. Omuz hizasında ve başınızın biraz önünde tutun. Bu sizin başlangıç ​​pozisyonunuzdur.',
      'Nefes alırken barı yavaşça omuzlarınıza doğru indirin.',
      'Nefes verirken barı tekrar başlangıç ​​pozisyonuna kaldırın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_kettlebell_snatch',
    'title': 'Kettlebell Snatch',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'kettlebell',
    'instructions': [
      'Halter ayak parmakları ile ayağın geri kalanı arasındaki bağlantının hemen üzerinde olacak şekilde ayaklarınızı omuz genişliğinde bir duruşa yerleştirin.',
      'Avuç içleriniz aşağıya bakacak şekilde, dizlerinizi bükün ve sırtınızı düz tutarak, omuz genişliğinden daha geniş bir kavrama kullanarak çubuğu kavrayın. Kalçalarınızı aşağı indirin ve sanki bir sandalyeye oturacakmış gibi vücudunuzun düştüğünden emin olun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Ayaklarınızla zemini hareketli bir platformmuş gibi itmeye başlayın ve aynı anda halteri bacaklarınıza yakın tutarak kaldırmaya başlayın.',
      'Bar uyluklarınızın ortasına ulaştığında bacaklarınızla zemini itin ve patlayıcı bir hareketle vücudunuzu tam ekstansiyona kadar kaldırın.',
      'Dirseklerinizi yana doğru kaldırırken ve mümkün olduğu kadar uzun süre çubuğun üzerinde tutarken, çubuğu yukarı kaldırırken omuzlarınızı omuz silkme hareketiyle geriye doğru kaldırın.',
      'Şimdi çok hızlı ama güçlü bir hareketle, vücudunuzu kontrol edilebilecek kadar yüksek bir noktaya ulaştığında halterin altına sokmanız ve kollarınızı kilitlerken ve çömelme pozisyonu alırken halteri başınızın üstünde tutarken düşmeniz gerekir.',
      'Kaldırmayı bitirmek için çömelme pozisyonundan yükselerek hareketi sonlandırın. Kaldırmanın sonunda her iki ayak aynı hizada olmalı ve halteri başınızın üzerinde tutacak şekilde kollar tamamen uzatılmış olmalıdır.'
    ]
  },
  {
    'id': 'ex_kettlebell_swing',
    'title': 'Kettlebell Swing',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'kettlebell',
    'instructions': []
  },
  {
    'id': 'ex_kettlebell_turkish_get_up',
    'title': 'Kettlebell Turkish Get Up',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'kettlebell',
    'instructions': [
      'Yere sırt üstü yatın ve dirseğinizi uzatarak kettlebell\'i en üst konuma doğru bastırın. Dizinizi kettlebell ile aynı tarafta bükün.',
      'Kettlebell\'i her zaman kilitli tutarak karşı tarafa dönün ve hamle pozisyonuna doğru ilerlemenize yardımcı olması için çalışmayan kolunuzu kullanın. Serbest elinizi kullanarak kendinizi oturma pozisyonuna itin, ardından tek dizinizin üzerinde ilerleyin.',
      'Kettlebell\'e bakarken yavaşça ayağa kalkın. Hareketi tersten başlangıç ​​pozisyonuna getirin ve tekrarlayın.'
    ]
  },
  {
    'id': 'ex_kipping_pull_up',
    'title': 'Kipping Pull Up',
    'type': 'reps_only',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_knee_raise_parallel_bars',
    'title': 'Knee Raise Parallel Bars',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_kneeling_pulldown_band',
    'title': 'Kneeling Pulldown (band)',
    'type': 'weight_reps',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_kneeling_push_up',
    'title': 'Kneeling Push Up',
    'type': 'reps_only',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'triceps',
      'shoulders'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_l_sit_hold',
    'title': 'L-Sit Hold',
    'type': 'duration',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [
      'triceps'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_landmine_180',
    'title': 'Landmine 180',
    'type': 'weight_reps',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [
      'shoulders',
      'chest',
      'upper_back',
      'traps',
      'biceps',
      'forearms'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_landmine_row',
    'title': 'Landmine Row',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_landmine_squat_and_press',
    'title': 'Landmine Squat and Press',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_lat_pulldown_band',
    'title': 'Lat Pulldown (Band)',
    'type': 'weight_reps',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'resistance_band',
    'instructions': []
  },
  {
    'id': 'ex_lat_pulldown_cable',
    'title': 'Lat Pulldown (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_lat_pulldown_machine',
    'title': 'Lat Pulldown (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_lat_pulldown_close_grip_cable',
    'title': 'Lat Pulldown - Close Grip (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_lateral_band_walks',
    'title': 'Lateral Band Walks',
    'type': 'reps_only',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'abductors'
    ],
    'equipment': 'resistance_band',
    'instructions': []
  },
  {
    'id': 'ex_lateral_box_jump',
    'title': 'Lateral Box Jump',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes',
      'calves'
    ],
    'equipment': 'other',
    'instructions': [
      'Yanınızda kısa bir kutu olacak şekilde rahat bir ayakta durma pozisyonu alın. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Esneme refleksini başlatmak için hızlı bir şekilde çeyrek çömelmeye dalın ve yukarı ve yana atlamak için hemen yönü tersine çevirin.',
      'Ayaklarınızın kutunun üzerinde iyi bir açıklığa sahip olmasını sağlamak için dizlerinizi yeterince yükseğe getirin.',
      'Darbeyi absorbe etmek için bacaklarınızı kullanarak kutunun ortasına inin.',
      'Dikkatlice kutunun diğer tarafına atlayın ve birkaç tekrar için ileri geri hareket etmeye devam edin.'
    ]
  },
  {
    'id': 'ex_lateral_leg_raises',
    'title': 'Lateral Leg Raises',
    'type': 'reps_only',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'abductors'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_lateral_lunge',
    'title': 'Lateral Lunge',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes',
      'abductors'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_lateral_raise_band',
    'title': 'Lateral Raise (Band)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [],
    'equipment': 'resistance_band',
    'instructions': []
  },
  {
    'id': 'ex_lateral_raise_cable',
    'title': 'Lateral Raise (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_lateral_raise_dumbbell',
    'title': 'Lateral Raise (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_lateral_raise_machine',
    'title': 'Lateral Raise (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_lateral_squat',
    'title': 'Lateral Squat',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes',
      'abductors'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_leg_extension_machine',
    'title': 'Leg Extension (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_leg_press_machine',
    'title': 'Leg Press (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'machine',
    'instructions': [
      'Bir leg press makinesi kullanarak, makinenin üzerine oturun ve bacaklarınızı orta (omuz genişliği) ayak duruşuyla doğrudan önünüzdeki platform üzerine yerleştirin. (Not: Bu tartışmanın amaçları doğrultusunda, genel gelişimi hedefleyen yukarıda açıklanan orta duruşu kullanacağız; ancak ayak konumlandırma bölümünde açıklanan üç duruştan herhangi birini seçebilirsiniz).',
      'Ağırlıklı platformu yerinde tutan güvenlik çubuklarını indirin ve bacaklarınız önünüzde tamamen uzayıncaya kadar platformu tamamen yukarı doğru bastırın. İpucu: Dizlerinizi kilitlemediğinizden emin olun. Gövdeniz ve bacaklarınız 90 derecelik mükemmel bir açı yapmalıdır. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Nefes alırken üst ve alt bacaklarınız 90 derecelik bir açı oluşturana kadar platformu yavaşça indirin.',
      'Esas olarak ayaklarınızın topuklarıyla iterek ve kuadriseps kaslarını kullanarak nefes verirken başlangıç ​​pozisyonuna geri dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın ve işiniz bittiğinde emniyet pimlerinin düzgün şekilde kilitlendiğinden emin olun. O platformun üzerinize tamamen yüklü olarak düşmesini istemezsiniz.'
    ]
  },
  {
    'id': 'ex_leg_press_horizontal_machine',
    'title': 'Leg Press Horizontal (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_leg_raise_parallel_bars',
    'title': 'Leg Raise Parallel Bars',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_low_cable_fly_crossovers',
    'title': 'Low Cable Fly Crossovers',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_low_row_suspension',
    'title': 'Low Row (Suspension)',
    'type': 'reps_only',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'suspension',
    'instructions': []
  },
  {
    'id': 'ex_lunge',
    'title': 'Lunge',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'none',
    'instructions': [
      'Bu egzersiz, güvenlik amacıyla en iyi şekilde bir squat rack\'in içinde gerçekleştirilir. Başlamak için önce çubuğu omuz hizasının hemen altındaki bir rafa yerleştirin. Doğru yükseklik seçilip bar yüklendikten sonra, barın altına girin ve omuzlarınızın arkasını (boynunuzun biraz altına) barın üzerine yerleştirin.',
      'Her iki taraftaki kollarınızı kullanarak çubuğu tutun ve önce bacaklarınızla iterek ve aynı zamanda gövdenizi düzleştirerek raftan kaldırın.',
      'Raftan uzaklaşın ve sağ bacağınızla öne doğru bir adım atın ve gövdenizi dik tutarak dengeyi korurken kalçalarınızın arasından çömelin. Aşağı inerken nefes alın. Not: Aşağı inerken dizinizin ayak parmaklarınızın ötesine geçmesine izin vermeyin; bu, diz ekleminde aşırı stres yaratacaktır. li>',
      'Esas olarak ayağınızın topuğunu kullanarak kendinizi yukarı itin ve nefes verirken başlangıç ​​pozisyonuna geri dönün.',
      'Hareketi önerilen tekrar sayısı kadar tekrarlayın ve ardından sol bacakla gerçekleştirin.'
    ]
  },
  {
    'id': 'ex_lunge_barbell',
    'title': 'Lunge (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Bu egzersiz, güvenlik amacıyla en iyi şekilde bir squat rack\'in içinde gerçekleştirilir. Başlamak için önce çubuğu omuz hizasının hemen altındaki bir rafa yerleştirin. Doğru yükseklik seçilip bar yüklendikten sonra, barın altına girin ve omuzlarınızın arkasını (boynunuzun biraz altına) barın üzerine yerleştirin.',
      'Her iki taraftaki kollarınızı kullanarak çubuğu tutun ve önce bacaklarınızla iterek ve aynı zamanda gövdenizi düzleştirerek raftan kaldırın.',
      'Raftan uzaklaşın ve sağ bacağınızla öne doğru bir adım atın ve gövdenizi dik tutarak dengeyi korurken kalçalarınızın arasından çömelin. Aşağı inerken nefes alın. Not: Aşağı inerken dizinizin ayak parmaklarınızın ötesine geçmesine izin vermeyin; bu, diz ekleminde aşırı stres yaratacaktır. li>',
      'Esas olarak ayağınızın topuğunu kullanarak kendinizi yukarı itin ve nefes verirken başlangıç ​​pozisyonuna geri dönün.',
      'Hareketi önerilen tekrar sayısı kadar tekrarlayın ve ardından sol bacakla gerçekleştirin.'
    ]
  },
  {
    'id': 'ex_lunge_dumbbell',
    'title': 'Lunge (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'dumbbell',
    'instructions': [
      'Bu egzersiz, güvenlik amacıyla en iyi şekilde bir squat rack\'in içinde gerçekleştirilir. Başlamak için önce çubuğu omuz hizasının hemen altındaki bir rafa yerleştirin. Doğru yükseklik seçilip bar yüklendikten sonra, barın altına girin ve omuzlarınızın arkasını (boynunuzun biraz altına) barın üzerine yerleştirin.',
      'Her iki taraftaki kollarınızı kullanarak çubuğu tutun ve önce bacaklarınızla iterek ve aynı zamanda gövdenizi düzleştirerek raftan kaldırın.',
      'Raftan uzaklaşın ve sağ bacağınızla öne doğru bir adım atın ve gövdenizi dik tutarak dengeyi korurken kalçalarınızın arasından çömelin. Aşağı inerken nefes alın. Not: Aşağı inerken dizinizin ayak parmaklarınızın ötesine geçmesine izin vermeyin; bu, diz ekleminde aşırı stres yaratacaktır. li>',
      'Esas olarak ayağınızın topuğunu kullanarak kendinizi yukarı itin ve nefes verirken başlangıç ​​pozisyonuna geri dönün.',
      'Hareketi önerilen tekrar sayısı kadar tekrarlayın ve ardından sol bacakla gerçekleştirin.'
    ]
  },
  {
    'id': 'ex_lying_knee_raise',
    'title': 'Lying Knee Raise',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_lying_leg_curl_machine',
    'title': 'Lying Leg Curl (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'hamstrings',
    'secondary_muscle_groups': [
      'calves'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_lying_leg_raise',
    'title': 'Lying Leg Raise',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_lying_neck_curls',
    'title': 'Lying Neck Curls',
    'type': 'reps_only',
    'primary_muscle_group': 'neck',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_lying_neck_curls_weighted',
    'title': 'Lying Neck Curls (Weighted)',
    'type': 'weight_reps',
    'primary_muscle_group': 'neck',
    'secondary_muscle_groups': [],
    'equipment': 'plate',
    'instructions': []
  },
  {
    'id': 'ex_lying_neck_extension',
    'title': 'Lying Neck Extension',
    'type': 'reps_only',
    'primary_muscle_group': 'neck',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_lying_neck_extension_weighted',
    'title': 'Lying Neck Extension (Weighted)',
    'type': 'weight_reps',
    'primary_muscle_group': 'neck',
    'secondary_muscle_groups': [],
    'equipment': 'plate',
    'instructions': []
  },
  {
    'id': 'ex_meadows_rows_barbell',
    'title': 'Meadows Rows (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_mountain_climber',
    'title': 'Mountain Climber',
    'type': 'reps_only',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_muscle_up',
    'title': 'Muscle Up',
    'type': 'reps_only',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Avuç içlerinizin tabanı halkaların üstünde olacak şekilde, sahte bir tutuş kullanarak halkaları kavrayın. Dirseklerinizi yanınıza doğru çekerek, dirseklerinizi esneterek yukarı çekme işlemini başlatın.',
      'Barfiksin en üst pozisyonuna ulaştığınızda, omuzlarınızı ileri doğru yuvarlarken halkaları koltuk altlarınıza doğru çekin, dirseklerinizin düz bir şekilde arkanıza hareket etmesine izin verin. Bu sizi hareketin dip kısmına devam etmek için uygun pozisyona getirir.',
      'Kontrolü ve dengeyi koruyarak hareketi tamamlamak için dirseğe doğru uzanın.',
      'Kendinizi yere indirirken dikkatli olun.'
    ]
  },
  {
    'id': 'ex_negative_pull_up',
    'title': 'Negative Pull Up',
    'type': 'bodyweight_weighted',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_nordic_hamstrings_curls',
    'title': 'Nordic Hamstrings Curls',
    'type': 'reps_only',
    'primary_muscle_group': 'hamstrings',
    'secondary_muscle_groups': [
      'glutes'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_oblique_crunch',
    'title': 'Oblique Crunch',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_one_arm_push_up',
    'title': 'One Arm Push Up',
    'type': 'reps_only',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_overhead_curl_cable',
    'title': 'Overhead Curl (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_overhead_dumbbell_lunge',
    'title': 'Overhead Dumbbell Lunge',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes',
      'shoulders',
      'triceps',
      'upper_back'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_overhead_plate_raise',
    'title': 'Overhead Plate Raise',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'traps'
    ],
    'equipment': 'plate',
    'instructions': []
  },
  {
    'id': 'ex_overhead_press_barbell',
    'title': 'Overhead Press (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'triceps',
      'abdominals'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_overhead_press_dumbbell',
    'title': 'Overhead Press (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'triceps'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_overhead_press_smith_machine',
    'title': 'Overhead Press (Smith Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_overhead_squat',
    'title': 'Overhead Squat',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Önünüzde yerde bir halter bulundurarak başlayın. Ayaklarınız birbirinden omuz genişliğinden daha geniş olmalıdır.',
      'Dizlerinizi bükün ve halteri kavramak için pronasyonlu bir kavrama (avuç içleriniz size dönük) kullanın. Kaldırmadan önce elleriniz birbirinden omuz genişliğinden daha geniş olmalıdır. Pozisyonunuzu aldıktan sonra halterinizi göğsünüzün üzerine dayanıncaya kadar yukarı kaldırın.',
      'Halteri başınızın üzerine ve hafifçe arkasına doğru hareket ettirin ve kollarınızın tamamen uzatıldığından emin olun. Başınızı her zaman dik tutun ve sırtınızı da düz tutun. Omuz bıçaklarınızı geri çekin. Bu sizin başlangıç ​​pozisyonunuzdur.',
      'Nefes alırken uyluklarınız yere paralel oluncaya kadar dizlerinizi bükerek ağırlığı yavaşça indirin. İpucu: Herhangi bir yaralanmayı önlemek için bu egzersizi yaparken sırtınızı düz tutun; kollarınız her zaman uzatılmış ve başınızın üzerinde kalmalıdır.',
      'Şimdi nefes verirken ağırlığı başlangıç ​​pozisyonuna getirmek için ayaklarınızı ve bacaklarınızı kullanın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_overhead_triceps_extension_cable',
    'title': 'Overhead Triceps Extension (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Ayaklarınızı kalça genişliğinde açın ve kettlebell\'i iki elinizle boynuzlarından tutun. Zil ellerinizin arkasında asılı kalacak şekilde kollarınız uzayıncaya kadar başınızın üzerine bastırın.',
      'Karınlarınızı destekleyin ve üst kollarınızı dik ve başınıza yakın tutun. Bu sizin başlangıç ​​pozisyonunuzdur.',
      'Kettlebell\'i başınızın arkasına indirmek için dirseklerinizi bükün, dirsekleriniz dışarı doğru açılmadan omuz hareketliliğinizin izin verdiği ölçüde ilerleyin.',
      'Kettlebell\'i başlangıç ​​pozisyonuna geri itmek için dirseklerinizi uzatın, üst kollarınızı sabit tutun.',
      'Göğüs kafenizi aşağıda tutun ve uzarken belinizin alt kısmını bükmekten kaçının.'
    ]
  },
  {
    'id': 'ex_partial_glute_bridge_barbell',
    'title': 'Partial Glute Bridge (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'adductors'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_pause_squat_barbell',
    'title': 'Pause Squat (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_pendlay_row_barbell',
    'title': 'Pendlay Row (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_pendulum_squat_machine',
    'title': 'Pendulum Squat (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_pike_pushup',
    'title': 'Pike Pushup',
    'type': 'reps_only',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'triceps',
      'chest'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_pilates',
    'title': 'Pilates',
    'type': 'duration',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_pinwheel_curl_dumbbell',
    'title': 'Pinwheel Curl (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_pistol_squat',
    'title': 'Pistol Squat',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'none',
    'instructions': [
      'Kettlebell\'i iki elinizle alın ve boynuzlarından tutun. Bir bacağınızı yerden kaldırın ve diğerinin üzerine çömelin.',
      'Dizinizi bükerek ve kalçalarınızla geriye oturarak, kettlebell\'i önünüzde tutarak çömelin.',
      'Alt pozisyonu bir saniye basılı tutun ve ardından hareketi tersine çevirerek topuktan ilerleyin ve başınızı ve göğsünüzü yukarıda tutun.',
      'Kendinizi tekrar indirin ve tekrarlayın.'
    ]
  },
  {
    'id': 'ex_plank',
    'title': 'Plank',
    'type': 'duration',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Yerde yüzüstü pozisyona geçin, ağırlığınızı ayak parmaklarınıza ve ön kollarınıza verin. Kollarınız bükülmüş ve doğrudan omzun altındadır.',
      'Vücudunuzu her zaman düz tutun ve bu pozisyonu mümkün olduğu kadar uzun süre koruyun. Zorluğu arttırmak için kol veya bacak kaldırılabilir.'
    ]
  },
  {
    'id': 'ex_plank_pushup',
    'title': 'Plank Pushup',
    'type': 'reps_only',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps',
      'abdominals'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_plate_curl',
    'title': 'Plate Curl',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'plate',
    'instructions': []
  },
  {
    'id': 'ex_plate_front_raise',
    'title': 'Plate Front Raise',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [],
    'equipment': 'plate',
    'instructions': []
  },
  {
    'id': 'ex_plate_press',
    'title': 'Plate Press',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'plate',
    'instructions': []
  },
  {
    'id': 'ex_plate_squeeze_svend_press',
    'title': 'Plate Squeeze (Svend Press)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'plate',
    'instructions': []
  },
  {
    'id': 'ex_power_clean',
    'title': 'Power Clean',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Ayaklarınız omuz genişliğinden biraz daha açık ve ayak parmaklarınız hafifçe dışarı bakacak şekilde ayakta durun.',
      'Çömelme ve çubuğu kapalı, pronasyonlu bir tutuşla kavrama. Elleriniz omuz genişliğinden biraz daha geniş olmalı ve dirsekler tamamen uzatılmış şekilde dizlerinizin dışında olmalıdır.',
      'Çubuğu, kaval kemiğinizin yaklaşık 1 inç önüne ve ayak parmaklarınızın üzerine yerleştirin.',
      'Sırtınız düz veya hafif kavisli olmalı, göğsünüz yukarıda ve dışarıda tutulmalı ve kürek kemikleriniz geri çekilmiş olmalıdır.',
      'Başınızı nötr bir pozisyonda (omurga ile aynı hizada ve eğilmemiş veya dönmemiş) ve gözleriniz düz ileri odaklanmış halde tutun. Bu aşamada nefes alın.',
      'Nefes verirken kalçalarınızı ve dizlerinizi kuvvetli bir şekilde uzatarak barı yerden kaldırın. İpucu: Üst gövde aynı açıyı korumalıdır. Henüz belinizi bükmeyin ve kalçaların omuzlardan önce yükselmesine izin vermeyin (bu, kalça kaslarını havaya itme ve diz arkası kaslarını germe etkisi yaratacaktır.',
      'Başınız nötr pozisyonda ve omuzlarınız çubuğun üzerinde olacak şekilde dirseklerinizi tamamen uzatılmış halde tutun.',
      'Bar yükseldikçe kaval kemiğine mümkün olduğunca yakın tutun.',
      'Bar dizlerin üzerinden geçerken kalçalarınızı öne doğru itin ve dizlerin kilitlenmesini önlemek için dizlerinizi hafifçe bükün. İpucu: Bu noktada uyluklarınız barın karşısında olmalıdır.',
      'Sırtınızı düz veya hafif kavisli, dirseklerinizi tamamen uzatılmış ve başınızı nötr tutun. İpucu: Bir sonraki aşamaya kadar nefesinizi tutacaksınız.',
      'Nefes alın ve ardından güçlü ve hızlı bir şekilde kalçalarınızı ve dizlerinizi uzatın ve ayak parmaklarınızın üzerinde durun.',
      'Barı mümkün olduğunca vücudunuza yakın tutun. İpucu: Sırtınız düz, dirsekleriniz yanlara dönük ve başınız nötr pozisyonda olmalıdır. Ayrıca omuzlarınızı barın üzerinde ve kollarınızı mümkün olduğu kadar düz tutun.',
      'Alt vücut eklemleriniz tamamen uzatıldığında, dirseklerinizi henüz bükmeden omuzlarınızı hızla yukarı doğru silkin. Hareketin bu kısmı sırasında nefes verin.',
      'Omuzlarınız en yüksek seviyeye ulaştığında dirseklerinizi esneterek vücudunuzu barın altına çekmeye başlayın.',
      'Kolları olabildiğince yükseğe ve uzun süre çekmeye devam edin. İpucu: Bu aşamanın patlayıcı doğasından dolayı, gövdeniz dik veya kavisli bir sırta sahip olacak, başınız hafifçe geriye doğru eğilecek ve ayaklarınızın yerle teması kaybolabilir.',
      'Alt gövde tamamen uzadıktan ve bar neredeyse maksimum yüksekliğe ulaştıktan sonra, vücudunuzu barın altına çekin ve kollarınızı barın etrafında ve altında döndürün.',
      'Eş zamanlı olarak kalçalarınızı ve dizlerinizi çeyrek çömelme pozisyonuna doğru esnetin.',
      'Kollarınız barın altına geldiğinde nefes alın ve dirseklerinizi kaldırarak üst kolları yere paralel konuma getirin. Çubuğu köprücük kemiklerinizin ve ön omuz kaslarınızın önünden geçirin.',
      'Çubuğu dik ve sıkı bir gövde, nötr bir baş pozisyonu ve düz ayaklarla yakalayın. Bu hareket sırasında nefes verin.',
      'Kalçalarınızı ve dizlerinizi tamamen dik bir pozisyona uzatarak ayağa kalkın.',
      'Çubuğun uyluklara kontrollü bir şekilde inmesini sağlamak için kolların kas gerginliğini kademeli olarak azaltarak çubuğu indirin. Bu hareket sırasında nefes alın.',
      'Barın uyluklar üzerindeki etkisini hafifletmek için kalçalarınızı ve dizlerinizi aynı anda esnetin.',
      'Çubuk yere değene kadar dirsekler tamamen uzatılmış halde çömelin.',
      'Aşama 1\'den başlayın ve önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_power_snatch',
    'title': 'Power Snatch',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Yerde yüklü bir halterle başlayın. Bar, kaval kemiğine yakın veya temas halinde olmalı ve bar üzerinde geniş bir tutuş sağlanmalıdır. Ayaklar kalçaların hemen altında olmalı ve ayaklar gerektiği gibi dışarı çıkmalıdır. Kalçalarınızı göğsünüz yukarıda ve başınız öne bakacak şekilde indirin. Omuzlar barın hemen önünde olmalıdır. Bu başlangıç ​​pozisyonu olacak.',
      'İlk çekişe topukların önünden geçerek çubuğu yerden kaldırarak başlayın. Bar dizleri geçene kadar arka açı aynı kalmalıdır.',
      'Kalça, diz ve ayak bileklerini uzatarak ikinci çekişe geçin ve çubuğu olabildiğince hızlı yukarı kaldırın. Bar vücuda yakın olmalıdır. Maksimum ekstansiyonda omuzlarınızı silkin ve dirseklerin yana doğru bükülmesine izin verin.',
      'Ayaklarınızı biraz daha geniş bir pozisyona alırken, barı başınızın üzerine kaldırırken kendinizi barın altına çekin. Bar kısmi çömelme şeklinde alınmalıdır. Çubuğu baş üstü konuma kilitleyerek çubuğu baş üstü konuma yükseltmeye devam edin.',
      'Ağırlık başınızın üzerinde olacak şekilde ayakta durma pozisyonuna dönün.'
    ]
  },
  {
    'id': 'ex_preacher_curl_barbell',
    'title': 'Preacher Curl (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Bu hareketi gerçekleştirmek için bir vaiz tezgahına ve bir E-Z çubuğuna ihtiyacınız olacak. E-Z kıvırma çubuğunu yakın iç tutamaktan tutun (ya birisinin size çubuğu vermesini sağlayın, ki bu tercih edilir ya da çoğu vaiz bankının sağladığı ön çubuk desteğinden çubuğu tutun). Avuç içleriniz öne bakmalı ve barın şekli nedeniyle hafifçe içe doğru eğilmelidir.',
      'Üst kollar vaiz sırası yastığına ve göğüs de ona dayalı olacak şekilde E-Z Curl Bar\'ı omuz uzunluğunda tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Nefes alırken, üst kolunuz uzatılıncaya ve bisepsleriniz tamamen gerilene kadar çubuğu yavaşça indirin.',
      'Nefes verirken, bicepsleriniz tamamen kasılana ve bar omuz hizasına gelene kadar ağırlığı yukarı doğru kıvırmak için bicepslerinizi kullanın. Bicepslerinizi sertçe sıkın ve bir saniye bu pozisyonda kalın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_preacher_curl_dumbbell',
    'title': 'Preacher Curl (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': [
      'Bu hareketi gerçekleştirmek için bir vaiz tezgahına ve bir E-Z çubuğuna ihtiyacınız olacak. E-Z kıvırma çubuğunu yakın iç tutamaktan tutun (ya birisinin size çubuğu vermesini sağlayın, ki bu tercih edilir ya da çoğu vaiz bankının sağladığı ön çubuk desteğinden çubuğu tutun). Avuç içleriniz öne bakmalı ve barın şekli nedeniyle hafifçe içe doğru eğilmelidir.',
      'Üst kollar vaiz sırası yastığına ve göğüs de ona dayalı olacak şekilde E-Z Curl Bar\'ı omuz uzunluğunda tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Nefes alırken, üst kolunuz uzatılıncaya ve bisepsleriniz tamamen gerilene kadar çubuğu yavaşça indirin.',
      'Nefes verirken, bicepsleriniz tamamen kasılana ve bar omuz hizasına gelene kadar ağırlığı yukarı doğru kıvırmak için bicepslerinizi kullanın. Bicepslerinizi sertçe sıkın ve bir saniye bu pozisyonda kalın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_preacher_curl_machine',
    'title': 'Preacher Curl (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Bu hareketi gerçekleştirmek için bir vaiz tezgahına ve bir E-Z çubuğuna ihtiyacınız olacak. E-Z kıvırma çubuğunu yakın iç tutamaktan tutun (ya birisinin size çubuğu vermesini sağlayın, ki bu tercih edilir ya da çoğu vaiz bankının sağladığı ön çubuk desteğinden çubuğu tutun). Avuç içleriniz öne bakmalı ve barın şekli nedeniyle hafifçe içe doğru eğilmelidir.',
      'Üst kollar vaiz sırası yastığına ve göğüs de ona dayalı olacak şekilde E-Z Curl Bar\'ı omuz uzunluğunda tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Nefes alırken, üst kolunuz uzatılıncaya ve bisepsleriniz tamamen gerilene kadar çubuğu yavaşça indirin.',
      'Nefes verirken, bicepsleriniz tamamen kasılana ve bar omuz hizasına gelene kadar ağırlığı yukarı doğru kıvırmak için bicepslerinizi kullanın. Bicepslerinizi sertçe sıkın ve bir saniye bu pozisyonda kalın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_press_under',
    'title': 'Press Under',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_pull_up',
    'title': 'Pull Up',
    'type': 'reps_only',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_pull_up_assisted',
    'title': 'Pull Up (Assisted)',
    'type': 'bodyweight_assisted',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': [
      'Bandı barfiks çubuğunun ortasından geçirin. Farklı düzeylerde yardım sağlamak için farklı bantları kullanabilirsiniz.',
      'Bandın ucunu aşağı çekin ve bükülmüş bir dizinizi ilmeğin içine yerleştirip dışarı kaymamasını sağlayın. Çubuğu orta ila geniş bir tutuşla tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Dirseğinizi bükerken latlarınızı kasarak kendinizi yukarı doğru çekin. Dirsek yanınıza doğru sürülmelidir. Çenenizi barın üzerinden geçirmeye çalışarak öne doğru çekin. Sallanma veya sarsılma hareketlerinden kaçının.',
      'Kısa bir duraklamanın ardından başlangıç ​​pozisyonuna dönün.'
    ]
  },
  {
    'id': 'ex_pull_up_band',
    'title': 'Pull Up (Band)',
    'type': 'bodyweight_assisted',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'resistance_band',
    'instructions': []
  },
  {
    'id': 'ex_pull_up_weighted',
    'title': 'Pull Up (Weighted)',
    'type': 'bodyweight_weighted',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_pullover_dumbbell',
    'title': 'Pullover (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'chest',
      'upper_back',
      'triceps'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_pullover_machine',
    'title': 'Pullover (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'chest',
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_push_press',
    'title': 'Push Press',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'triceps',
      'quadriceps'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_push_up',
    'title': 'Push Up',
    'type': 'reps_only',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'triceps',
      'shoulders'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_push_up_weighted',
    'title': 'Push Up (Weighted)',
    'type': 'bodyweight_weighted',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'triceps',
      'shoulders'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_push_up_close_grip',
    'title': 'Push Up - Close Grip',
    'type': 'reps_only',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'triceps',
      'shoulders'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_rack_pull',
    'title': 'Rack Pull',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings',
      'lower_back',
      'lats',
      'traps'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_rear_delt_reverse_fly_cable',
    'title': 'Rear Delt Reverse Fly (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'upper_back'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_rear_delt_reverse_fly_dumbbell',
    'title': 'Rear Delt Reverse Fly (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'upper_back'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_rear_delt_reverse_fly_machine',
    'title': 'Rear Delt Reverse Fly (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'upper_back'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_rear_kick_machine',
    'title': 'Rear Kick (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_recumbent_bike',
    'title': 'Recumbent Bike',
    'type': 'distance_duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Başlamak için bisiklete oturun ve koltuğu boyunuza göre ayarlayın.',
      'Menüden istediğiniz seçeneği seçin. Açmak için pedal çevirmeye başlamanız gerekebilir. Manuel ayarı kullanabilir veya kullanılacak bir program seçebilirsiniz. Genellikle egzersiz sırasında yakılan kalori miktarını tahmin etmek için yaşınızı ve kilonuzu girebilirsiniz. Direnç seviyesi antrenman boyunca değiştirilebilir. Tutma yerleri, uygun yoğunlukta kalmanıza yardımcı olmak amacıyla kalp atış hızınızı izlemek için kullanılabilir.',
      'Yatay bisikletler rahatlık, kardiyovasküler faydalar sunar ve diğer aktivitelere göre daha az etkiye sahiptir. 150 lb\'lik bir kişi, 450 kalori veya daha fazla koşmaya kıyasla, 30 dakika boyunca orta bir hızda bisiklet sürerken yaklaşık 230 kalori yakacaktır.'
    ]
  },
  {
    'id': 'ex_renegade_row_dumbbell',
    'title': 'Renegade Row (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_reverse_crunch',
    'title': 'Reverse Crunch',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Bacaklarınız tamamen uzatılmış ve kollarınız gövdenizin yanlarında, avuçlarınız yerde olacak şekilde yere uzanın. Egzersizin tamamı boyunca kollarınız sabit olmalıdır.',
      'Bacaklarınızı, uyluklarınız yere dik ve ayaklarınız bir arada ve yere paralel olacak şekilde yukarı doğru hareket ettirin. Bu başlangıç ​​pozisyonudur.',
      'Nefes alırken, leğen kemiğinizi geriye doğru yuvarlarken ve kalçalarınızı yerden kaldırırken bacaklarınızı gövdeye doğru hareket ettirin. Bu hareketin sonunda dizleriniz göğsünüze değecek.',
      'Kasılmayı bir saniye kadar tutun ve nefes verirken bacaklarınızı başlangıç ​​pozisyonuna getirin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_reverse_curl_barbell',
    'title': 'Reverse Curl (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_reverse_curl_cable',
    'title': 'Reverse Curl (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_reverse_curl_dumbbell',
    'title': 'Reverse Curl (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_reverse_fly_single_arm_cable',
    'title': 'Reverse Fly Single Arm (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'upper_back'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_reverse_grip_concentration_curl',
    'title': 'Reverse Grip Concentration Curl',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_reverse_grip_lat_pulldown_cable',
    'title': 'Reverse Grip Lat Pulldown (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_reverse_grip_triceps_pushdown',
    'title': 'Reverse Grip Triceps Pushdown',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Yüksek kasnaklı bir makineye bir çubuk ataşmanı (düz veya e-z) yerleştirerek başlayın.',
      'Bar aparatına dönük olarak, avuç içleriniz omuz genişliğinde yukarı bakacak şekilde (supinasyonlu kavrama) tutun. Kollarınız yanlarınızdan tamamen uzatılıncaya kadar latlarınızı kullanarak barı indirin. İpucu: Dirsekleriniz yanlarınızda olmalı ve ayaklarınız birbirinden omuz genişliğinde açık olmalıdır. Bu başlangıç ​​pozisyonudur.',
      'Nefes alırken bar aparatını göğsünüzle aynı hizada olacak şekilde yavaşça yukarı kaldırın. Yalnızca önkollar hareket etmeli ve dirsekler/üst kollar her zaman yanınızda sabit olmalıdır.',
      'Daha sonra nefes verirken ve triceps kaslarınızı sert bir şekilde kasarken, kablo çubuğunu orijinal başlangıç ​​pozisyonuna indirmeye başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_reverse_hyperextension',
    'title': 'Reverse Hyperextension',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'lower_back'
    ],
    'equipment': 'machine',
    'instructions': [
      'Uygun bir ağırlık yükledikten sonra ayaklarınızı pedlerin arasına yerleştirin. Pozisyonunuzu korumak için kolları tutarken kalçalarınızın arkadan sarkmasına izin vererek üst pedin üzerine uzanın.',
      'Harekete başlamak için kalçalarınızı esnetin ve bacakları öne doğru çekin.',
      'Kalçaları uzatarak ve bacağını geriye doğru tekmeleyerek hareketi tersine çevirin. Bu harekette kalçayı aşırı uzatmamak, tüm hareket açıklığının gerisinde kalmamak çok önemlidir.',
      'Kalçanızı tekrar esneterek, taşıyıcıyı mümkün olduğu kadar ileri doğru çekerek geri dönün.',
      'İstenilen sayıda tekrar için tekrarlayın.'
    ]
  },
  {
    'id': 'ex_reverse_lunge',
    'title': 'Reverse Lunge',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_reverse_lunge_barbell',
    'title': 'Reverse Lunge (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_reverse_lunge_dumbbell',
    'title': 'Reverse Lunge (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_reverse_plank',
    'title': 'Reverse Plank',
    'type': 'duration',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [
      'triceps'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_reverse_wrist_curl_dumbbell',
    'title': 'Reverse Wrist Curl (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'forearms',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_ring_dips',
    'title': 'Ring Dips',
    'type': 'reps_only',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'none',
    'instructions': [
      'Her elinize birer halka tutun ve ardından kollarınız kilitliyken başlangıç ​​pozisyonuna girmenize yardımcı olacak küçük bir sıçrama yapın.',
      'Dirseğinizi bükerek başlayın, kollarınız 90 derece kırılıncaya kadar vücudunuzu indirin. Sallanmaktan kaçının ve iniş boyunca iyi bir duruş sergileyin.',
      'Dirseğinizi uzatarak hareketi tersine çevirin ve kendinizi başlangıç ​​pozisyonuna geri itin.',
      'İstenilen sayıda tekrar için tekrarlayın.'
    ]
  },
  {
    'id': 'ex_ring_pull_up',
    'title': 'Ring Pull Up',
    'type': 'reps_only',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'other',
    'instructions': []
  },
  {
    'id': 'ex_ring_push_up',
    'title': 'Ring Push Up',
    'type': 'reps_only',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [
      'shoulders',
      'triceps'
    ],
    'equipment': 'other',
    'instructions': []
  },
  {
    'id': 'ex_romanian_deadlift_barbell',
    'title': 'Romanian Deadlift (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'hamstrings',
    'secondary_muscle_groups': [
      'glutes',
      'lower_back',
      'upper_back',
      'lats'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Önünüze yere bir halter koyun ve omuz genişliğinden biraz daha geniş, pronasyonlu (avuç içi aşağı bakacak şekilde) bir tutuş kullanarak kavrayın. İpucu: Kullanılan ağırlığa bağlı olarak, egzersizi gerçekleştirmek için bilek bandajlarına ve daha iyi hareket aralığı sağlamak için yükseltilmiş bir platforma ihtiyacınız olabilir.',
      'Dizlerinizi hafifçe bükün ve kaval kemiklerinizi dikey, kalçalarınızı geride ve sırtınızı düz tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Sırtınızı ve kollarınızı her zaman tamamen düz tutarak, nefes verirken kalçalarınızı kullanarak barı kaldırın. İpucu: Hareket hızlı değil istikrarlı ve kontrol altında olmalıdır.',
      'Tamamen dik durduktan sonra, çömelmenin aksine, kalçalarınızı geriye doğru iterek, dizlerinizi yalnızca hafifçe bükerek çubuğu indirin. İpucu: Hareketin başında derin bir nefes alın ve göğsünüzü dik tutun. Aşağı inerken nefesinizi tutun ve hareketi tamamlarken nefes verin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_romanian_deadlift_dumbbell',
    'title': 'Romanian Deadlift (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'hamstrings',
    'secondary_muscle_groups': [
      'glutes',
      'lower_back',
      'upper_back',
      'lats'
    ],
    'equipment': 'dumbbell',
    'instructions': [
      'Önünüze yere bir halter koyun ve omuz genişliğinden biraz daha geniş, pronasyonlu (avuç içi aşağı bakacak şekilde) bir tutuş kullanarak kavrayın. İpucu: Kullanılan ağırlığa bağlı olarak, egzersizi gerçekleştirmek için bilek bandajlarına ve daha iyi hareket aralığı sağlamak için yükseltilmiş bir platforma ihtiyacınız olabilir.',
      'Dizlerinizi hafifçe bükün ve kaval kemiklerinizi dikey, kalçalarınızı geride ve sırtınızı düz tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Sırtınızı ve kollarınızı her zaman tamamen düz tutarak, nefes verirken kalçalarınızı kullanarak barı kaldırın. İpucu: Hareket hızlı değil istikrarlı ve kontrol altında olmalıdır.',
      'Tamamen dik durduktan sonra, çömelmenin aksine, kalçalarınızı geriye doğru iterek, dizlerinizi yalnızca hafifçe bükerek çubuğu indirin. İpucu: Hareketin başında derin bir nefes alın ve göğsünüzü dik tutun. Aşağı inerken nefesinizi tutun ve hareketi tamamlarken nefes verin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_romanian_deadlift_smith_machine',
    'title': 'Romanian Deadlift (Smith Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'hamstrings',
    'secondary_muscle_groups': [
      'glutes',
      'lower_back',
      'upper_back',
      'lats'
    ],
    'equipment': 'machine',
    'instructions': [
      'Önünüze yere bir halter koyun ve omuz genişliğinden biraz daha geniş, pronasyonlu (avuç içi aşağı bakacak şekilde) bir tutuş kullanarak kavrayın. İpucu: Kullanılan ağırlığa bağlı olarak, egzersizi gerçekleştirmek için bilek bandajlarına ve daha iyi hareket aralığı sağlamak için yükseltilmiş bir platforma ihtiyacınız olabilir.',
      'Dizlerinizi hafifçe bükün ve kaval kemiklerinizi dikey, kalçalarınızı geride ve sırtınızı düz tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Sırtınızı ve kollarınızı her zaman tamamen düz tutarak, nefes verirken kalçalarınızı kullanarak barı kaldırın. İpucu: Hareket hızlı değil istikrarlı ve kontrol altında olmalıdır.',
      'Tamamen dik durduktan sonra, çömelmenin aksine, kalçalarınızı geriye doğru iterek, dizlerinizi yalnızca hafifçe bükerek çubuğu indirin. İpucu: Hareketin başında derin bir nefes alın ve göğsünüzü dik tutun. Aşağı inerken nefesinizi tutun ve hareketi tamamlarken nefes verin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_rope_cable_curl',
    'title': 'Rope Cable Curl',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_rope_straight_arm_pulldown',
    'title': 'Rope Straight Arm Pulldown',
    'type': 'weight_reps',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': [
      'Yüksek bir makaraya ip bağlayın ve ağırlık seçiminizi yapın. Ayaklarınız sendeleyerek makaradan birkaç metre geride durun ve ipi iki elinizle tutun. Kalçanızdan öne doğru eğilin, sırtınızı düz tutun, kollarınız önünüzde uzatılmış halde olsun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Kollarınızı düz tutarak ipi kalçalarınıza doğru çekmek için omuzunuzu uzatın.',
      'Hareketin alt noktasında duraklayın ve latlerinizi sıkın.',
      'Ağırlığın tamamen yığının üzerinde durmasına izin vermeden başlangıç ​​pozisyonuna dönün.'
    ]
  },
  {
    'id': 'ex_rowing_machine',
    'title': 'Rowing Machine',
    'type': 'distance_duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_running',
    'title': 'Running',
    'type': 'distance_duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_russian_twist_bodyweight',
    'title': 'Russian Twist (Bodyweight)',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Ayaklarınızı ya hareket etmeyecek bir şeyin altına koyarak ya da bir partnerinizin ayaklarınızı tutmasını sağlayarak yere uzanın. Bacaklarınız dizlerden bükülmelidir.',
      'Üst vücudunuzu, uyluklarınızla hayali bir V şekli oluşturacak şekilde yükseltin. Kollarınız gövdenize dik olarak önünüzde tamamen uzatılmalı ve eller kenetlenmiş olmalıdır. Bu başlangıç ​​pozisyonudur.',
      'Nefes verirken kollarınız yere paralel oluncaya kadar gövdenizi sağ tarafa doğru çevirin.',
      'Kasılmayı bir saniye kadar tutun ve nefes verirken başlangıç ​​pozisyonuna dönün. Şimdi sağ tarafa uyguladığınız tekniklerin aynısını yaparak karşı tarafa geçin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_russian_twist_weighted',
    'title': 'Russian Twist (Weighted)',
    'type': 'weight_reps',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'plate',
    'instructions': [
      'Ayaklarınızı ya hareket etmeyecek bir şeyin altına koyarak ya da bir partnerinizin ayaklarınızı tutmasını sağlayarak yere uzanın. Bacaklarınız dizlerden bükülmelidir.',
      'Üst vücudunuzu, uyluklarınızla hayali bir V şekli oluşturacak şekilde yükseltin. Kollarınız gövdenize dik olarak önünüzde tamamen uzatılmalı ve eller kenetlenmiş olmalıdır. Bu başlangıç ​​pozisyonudur.',
      'Nefes verirken kollarınız yere paralel oluncaya kadar gövdenizi sağ tarafa doğru çevirin.',
      'Kasılmayı bir saniye kadar tutun ve nefes verirken başlangıç ​​pozisyonuna dönün. Şimdi sağ tarafa uyguladığınız tekniklerin aynısını yaparak karşı tarafa geçin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_scapular_pull_ups',
    'title': 'Scapular Pull Ups',
    'type': 'reps_only',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'forearms'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_seal_row_barbell',
    'title': 'Seal Row (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_seal_row_dumbbell',
    'title': 'Seal Row (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_seated_cable_row_bar_grip',
    'title': 'Seated Cable Row - Bar Grip',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_seated_cable_row_bar_wide_grip',
    'title': 'Seated Cable Row - Bar Wide Grip',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'traps',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_seated_cable_row_v_grip_cable',
    'title': 'Seated Cable Row - V Grip (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_seated_calf_raise',
    'title': 'Seated Calf Raise',
    'type': 'weight_reps',
    'primary_muscle_group': 'calves',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Makinenin üzerine oturun ve ayak parmaklarınızı platformun topuklar dışarı doğru uzanan alt kısmına yerleştirin. Bu bölümün başına göre istediğiniz ayak parmağı konumunu (ileri, içeri veya dışarı) seçin.',
      'Alt uyluklarınızı, uyluklarınızın yüksekliğine göre ayarlanması gereken kaldıraç yastığının altına yerleştirin. Şimdi öne doğru kaymasını önlemek için ellerinizi kol desteğinin üzerine koyun.',
      'Topuklarınızı yukarı doğru iterek kolu hafifçe kaldırın ve güvenlik çubuğunu serbest bırakın. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Baldırlarınız tamamen gerilene kadar ayak bileklerinizi bükerek topuklarınızı yavaşça indirin. Bu hareketi yaparken nefes alın.',
      'Baldırlarınızı kasıp nefes verirken ayak bileklerini mümkün olduğunca yükseğe uzatarak topuklarınızı kaldırın. Üst kasılmayı bir saniye kadar tutun.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_seated_chest_flys_cable',
    'title': 'Seated Chest Flys (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_seated_dip_machine',
    'title': 'Seated Dip Machine',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [
      'chest',
      'shoulders'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_seated_incline_curl_dumbbell',
    'title': 'Seated Incline Curl (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_seated_incline_hammer_curl_dumbbell',
    'title': 'Seated Incline Hammer Curl (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_seated_lateral_raise_dumbbell',
    'title': 'Seated Lateral Raise (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': [
      'Karşılıklı iki alçak makaranın ortasında durun ve hemen arkanıza düz bir bench yerleştirin (kendinize dik olacak şekilde; bankın dar kenarı arkanızda olmalıdır). Her makarada kullanılacak ağırlığı seçin.',
      'Şimdi ayaklarınız dizlerinizin önüne gelecek şekilde arkanızdaki düz bankın kenarına oturun.',
      'Sırtınızı düz tutarak öne doğru eğin ve gövdenizi uyluklarınıza yaslayın.',
      'Birisinin size makaralara bağlı tek kulpları vermesini sağlayın. Ağırlığınızı seçtikten sonra sol makarayı sağ elinizle, sağ makarayı da sol elinizle tutun. Makaralar dizlerinizin altından geçmeli ve kollarınız avuç içleriniz birbirine bakacak ve dirsekleriniz hafif bükülü olacak şekilde uzatılmalıdır. Bu başlangıç ​​pozisyonu olacak.',
      'Kolları sabit tutarken üst kolları yere paralel ve omuz hizasında oluncaya kadar yanlara doğru kaldırın. Bu hareketi yaparken nefes verin ve kasılmayı bir saniye kadar tutun.',
      'Nefes alırken kollarınızı yavaşça başlangıç ​​pozisyonuna indirin.',
      'Önerilen tekrar sayısı kadar tekrarlayın. İpucu: Egzersiz boyunca üst kollarınızı gövdeye dik tutun ve dirsek pozisyonunu sabit tutun (10 ila 30 derece açı).'
    ]
  },
  {
    'id': 'ex_seated_leg_curl_machine',
    'title': 'Seated Leg Curl (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'hamstrings',
    'secondary_muscle_groups': [
      'calves'
    ],
    'equipment': 'machine',
    'instructions': [
      'Makine kolunu boyunuza göre ayarlayın ve sırtınız arka destek yastığına dayalı olacak şekilde makinenin üzerine oturun.',
      'Alt bacağın arkasını yastıklı kolun üzerine yerleştirin (baldırların sadece birkaç inç altına) ve kucak pedini dizlerinizin hemen üzerinde uyluklarınıza karşı sabitleyin. Daha sonra ayak parmaklarınızı düz bir şekilde işaret ederek makinenin yan tutamaklarını kavrayın (veya diğer iki duruştan herhangi birini de kullanabilirsiniz) ve bacakların tam önünüzde tamamen düz olduğundan emin olun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Nefes verirken dizlerinizi bükerek makinenin kolunu uyluklarınızın arkasına doğru mümkün olduğunca çekin. Gövdenizi her zaman sabit tutun. Sözleşmeli pozisyonu bir saniye basılı tutun.',
      'Nefes alırken yavaşça başlangıç pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_seated_overhead_press_barbell',
    'title': 'Seated Overhead Press (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'triceps'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_seated_overhead_press_dumbbell',
    'title': 'Seated Overhead Press (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'triceps'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_seated_palms_up_wrist_curl',
    'title': 'Seated Palms Up Wrist Curl',
    'type': 'weight_reps',
    'primary_muscle_group': 'forearms',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_seated_row_machine',
    'title': 'Seated Row (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_seated_shoulder_press_machine',
    'title': 'Seated Shoulder Press (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_seated_triceps_press',
    'title': 'Seated Triceps Press',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Sırt destekli bir bankta oturun ve bir dambılı iki elinizle kavrayın ve kol uzunluğunda başınızın üstünde tutun. İpucu: Daha iyi bir yol, özellikle de çok ağırsa birinin size vermesini sağlamaktır. Direnç avuçlarınızın içinde, başparmaklarınız da onun etrafında olacak şekilde durmalıdır. Avuç içi içe doğru bakmalıdır. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Üst kollarınızı başınıza yakın (dirsekleriniz içeride) ve yere dik tutarak, ön kollarınız bisepslerinize değene kadar direnci başınızın arkasında yarım daire şeklinde bir hareketle indirin. İpucu: Üst kollar sabit kalmalı ve yalnızca ön kollar hareket etmelidir. Bu adımı gerçekleştirirken nefes alın.',
      'Dambılı kaldırmak için trisepsi kullanarak başlangıç ​​pozisyonuna geri dönün. Bu adımı gerçekleştirirken nefes verin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_seated_wrist_curl_barbell',
    'title': 'Seated Wrist Curl (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'forearms',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_seated_wrist_extension_barbell',
    'title': 'Seated Wrist Extension (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'forearms',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_shoulder_press_dumbbell',
    'title': 'Shoulder Press (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'triceps'
    ],
    'equipment': 'dumbbell',
    'instructions': [
      'Bir çömelme rafında sırt destekli bir bankta oturun. Halterinizi başınızın hemen üzerinde bir yüksekliğe konumlandırın. Halteri pronasyonlu bir tutuşla (avuç içleri öne bakacak şekilde) kavrayın.',
      'Doğru kavrama genişliğine sahip halteri aldığınızda, kollarınızı kilitleyerek halteri başınızın üzerine kaldırın. Omuz hizasında ve başınızın biraz önünde tutun. Bu sizin başlangıç ​​pozisyonunuzdur.',
      'Nefes alırken barı yavaşça omuzlarınıza doğru indirin.',
      'Nefes verirken barı tekrar başlangıç ​​pozisyonuna kaldırın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_shoulder_press_machine_plates',
    'title': 'Shoulder Press (Machine Plates)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': [
      'Bir çömelme rafında sırt destekli bir bankta oturun. Halterinizi başınızın hemen üzerinde bir yüksekliğe konumlandırın. Halteri pronasyonlu bir tutuşla (avuç içleri öne bakacak şekilde) kavrayın.',
      'Doğru kavrama genişliğine sahip halteri aldığınızda, kollarınızı kilitleyerek halteri başınızın üzerine kaldırın. Omuz hizasında ve başınızın biraz önünde tutun. Bu sizin başlangıç ​​pozisyonunuzdur.',
      'Nefes alırken barı yavaşça omuzlarınıza doğru indirin.',
      'Nefes verirken barı tekrar başlangıç ​​pozisyonuna kaldırın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_shoulder_taps',
    'title': 'Shoulder Taps',
    'type': 'reps_only',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'chest',
      'triceps'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_shrug_barbell',
    'title': 'Shrug (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'traps',
    'secondary_muscle_groups': [
      'neck'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Pronasyonlu bir tutuş kullanarak (avuç içleri uyluklara bakacak şekilde) iki elinizle önünüzde bir halter tutarken ayaklarınız omuz genişliğinde olacak şekilde dik durun. İpucu: Elleriniz omuz genişliğinden biraz daha geniş olmalıdır. Daha iyi kavrama için bu egzersizde bilek bandajlarını kullanabilirsiniz. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Nefes verirken omuzlarınızı gidebildiğiniz kadar yukarı kaldırın ve kasılmayı bir saniye kadar tutun. İpucu: Bicepslerinizi kullanarak halteri kaldırmaya çalışmaktan kaçının.',
      'Nefes alırken yavaşça başlangıç pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_shrug_cable',
    'title': 'Shrug (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'traps',
    'secondary_muscle_groups': [
      'neck'
    ],
    'equipment': 'machine',
    'instructions': [
      'Pronasyonlu bir tutuş kullanarak (avuç içleri uyluklara bakacak şekilde) iki elinizle önünüzde bir halter tutarken ayaklarınız omuz genişliğinde olacak şekilde dik durun. İpucu: Elleriniz omuz genişliğinden biraz daha geniş olmalıdır. Daha iyi kavrama için bu egzersizde bilek bandajlarını kullanabilirsiniz. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Nefes verirken omuzlarınızı gidebildiğiniz kadar yukarı kaldırın ve kasılmayı bir saniye kadar tutun. İpucu: Bicepslerinizi kullanarak halteri kaldırmaya çalışmaktan kaçının.',
      'Nefes alırken yavaşça başlangıç pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_shrug_dumbbell',
    'title': 'Shrug (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'traps',
    'secondary_muscle_groups': [
      'neck'
    ],
    'equipment': 'dumbbell',
    'instructions': [
      'Pronasyonlu bir tutuş kullanarak (avuç içleri uyluklara bakacak şekilde) iki elinizle önünüzde bir halter tutarken ayaklarınız omuz genişliğinde olacak şekilde dik durun. İpucu: Elleriniz omuz genişliğinden biraz daha geniş olmalıdır. Daha iyi kavrama için bu egzersizde bilek bandajlarını kullanabilirsiniz. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Nefes verirken omuzlarınızı gidebildiğiniz kadar yukarı kaldırın ve kasılmayı bir saniye kadar tutun. İpucu: Bicepslerinizi kullanarak halteri kaldırmaya çalışmaktan kaçının.',
      'Nefes alırken yavaşça başlangıç pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_shrug_machine',
    'title': 'Shrug (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'traps',
    'secondary_muscle_groups': [
      'neck'
    ],
    'equipment': 'machine',
    'instructions': [
      'Pronasyonlu bir tutuş kullanarak (avuç içleri uyluklara bakacak şekilde) iki elinizle önünüzde bir halter tutarken ayaklarınız omuz genişliğinde olacak şekilde dik durun. İpucu: Elleriniz omuz genişliğinden biraz daha geniş olmalıdır. Daha iyi kavrama için bu egzersizde bilek bandajlarını kullanabilirsiniz. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Nefes verirken omuzlarınızı gidebildiğiniz kadar yukarı kaldırın ve kasılmayı bir saniye kadar tutun. İpucu: Bicepslerinizi kullanarak halteri kaldırmaya çalışmaktan kaçının.',
      'Nefes alırken yavaşça başlangıç pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_shrug_smith_machine',
    'title': 'Shrug (Smith Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'traps',
    'secondary_muscle_groups': [
      'neck'
    ],
    'equipment': 'machine',
    'instructions': [
      'Pronasyonlu bir tutuş kullanarak (avuç içleri uyluklara bakacak şekilde) iki elinizle önünüzde bir halter tutarken ayaklarınız omuz genişliğinde olacak şekilde dik durun. İpucu: Elleriniz omuz genişliğinden biraz daha geniş olmalıdır. Daha iyi kavrama için bu egzersizde bilek bandajlarını kullanabilirsiniz. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Nefes verirken omuzlarınızı gidebildiğiniz kadar yukarı kaldırın ve kasılmayı bir saniye kadar tutun. İpucu: Bicepslerinizi kullanarak halteri kaldırmaya çalışmaktan kaçının.',
      'Nefes alırken yavaşça başlangıç pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_side_bend',
    'title': 'Side Bend',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Omuzlarınızın arkasına (boynunuzun biraz altına) yerleştirilmiş bir halter tutarken dik durun. Ayaklarınız omuz genişliğinde açık olmalıdır. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Sırtınızı dik ve başınızı dik tutarak sadece belinizi mümkün olduğunca sağa doğru bükün. Yan tarafa doğru eğilirken nefes alın. Daha sonra bir saniye bekleyin ve nefes verirken başlangıç ​​pozisyonuna dönün. İpucu: Vücudun geri kalanını sabit tutun.',
      'Şimdi hareketi tekrarlayın ancak bunun yerine sola doğru eğilin. Bir saniye bekleyin ve başlangıç ​​pozisyonuna geri dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_side_bend_dumbbell',
    'title': 'Side Bend (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': [
      'Omuzlarınızın arkasına (boynunuzun biraz altına) yerleştirilmiş bir halter tutarken dik durun. Ayaklarınız omuz genişliğinde açık olmalıdır. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Sırtınızı dik ve başınızı dik tutarak sadece belinizi mümkün olduğunca sağa doğru bükün. Yan tarafa doğru eğilirken nefes alın. Daha sonra bir saniye bekleyin ve nefes verirken başlangıç ​​pozisyonuna dönün. İpucu: Vücudun geri kalanını sabit tutun.',
      'Şimdi hareketi tekrarlayın ancak bunun yerine sola doğru eğilin. Bir saniye bekleyin ve başlangıç ​​pozisyonuna geri dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_side_plank',
    'title': 'Side Plank',
    'type': 'duration',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_single_arm_cable_crossover',
    'title': 'Single Arm Cable Crossover',
    'type': 'weight_reps',
    'primary_muscle_group': 'chest',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Makaraları yüksek konuma getirerek başlayın, kullanılacak direnci seçin ve her iki elinize de birer tutamak alın.',
      'Kollarınız önünüzde uzatılmış halde, ellerinizi bir araya getirerek her iki makaranın önüne doğru bir adım atın. Öne doğru eğilirken başınız ve göğsünüz yukarıda olmalı, ayaklarınız ise sendelemeli. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Sol kolunuzu yerinde tutarak sağ kolunuzun yana doğru uzamasına izin verin ve dirseğinizin hafif bükülmesini sağlayın. Sağ kol yaklaşık omuz hizasında vücuda dik olmalıdır.',
      'Elinizi vücudun orta çizgisine doğru çekerek kolunuzu başlangıç ​​pozisyonuna geri getirin.',
      'Başlangıç ​​pozisyonunda bir saniye bekleyin ve hareketi diğer tarafta tekrarlayın. Belirlenen tekrar sayısı kadar ileri geri hareket etmeye devam edin.'
    ]
  },
  {
    'id': 'ex_single_arm_cable_row',
    'title': 'Single Arm Cable Row',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_single_arm_curl_cable',
    'title': 'Single Arm Curl (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_single_arm_landmine_press_barbell',
    'title': 'Single Arm Landmine Press (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'triceps',
      'chest'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_single_arm_lat_pulldown',
    'title': 'Single Arm Lat Pulldown',
    'type': 'weight_reps',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_single_arm_lateral_raise_cable',
    'title': 'Single Arm Lateral Raise (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_single_arm_tricep_extension_dumbbell',
    'title': 'Single Arm Tricep Extension (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_single_arm_triceps_pushdown_cable',
    'title': 'Single Arm Triceps Pushdown (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_single_leg_extensions',
    'title': 'Single Leg Extensions',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_single_leg_glute_bridge',
    'title': 'Single Leg Glute Bridge',
    'type': 'reps_only',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps'
    ],
    'equipment': 'none',
    'instructions': [
      'Ayaklarınız düz ve dizleriniz bükük olacak şekilde yere yatın.',
      'Bir bacağınızı yerden kaldırın, dizinizi göğsünüze doğru çekin. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Hareketi topuğunuzun içinden geçerek, kalçanızı yukarı doğru uzatarak ve kalça kaslarınızı yerden kaldırarak gerçekleştirin.',
      'Mümkün olduğu kadar uzatın, duraklayın ve ardından başlangıç ​​pozisyonuna dönün.'
    ]
  },
  {
    'id': 'ex_single_leg_hip_thrust',
    'title': 'Single Leg Hip Thrust',
    'type': 'reps_only',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_single_leg_hip_thrust_dumbbell',
    'title': 'Single Leg Hip Thrust (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_single_leg_press_machine',
    'title': 'Single Leg Press (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_single_leg_romanian_deadlift_barbell',
    'title': 'Single Leg Romanian Deadlift (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'hamstrings',
    'secondary_muscle_groups': [
      'glutes',
      'lower_back',
      'upper_back',
      'lats'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_single_leg_romanian_deadlift_dumbbell',
    'title': 'Single Leg Romanian Deadlift (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'hamstrings',
    'secondary_muscle_groups': [
      'glutes',
      'lower_back'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_single_leg_standing_calf_raise',
    'title': 'Single Leg Standing Calf Raise',
    'type': 'reps_only',
    'primary_muscle_group': 'calves',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_single_leg_standing_calf_raise_barbell',
    'title': 'Single Leg Standing Calf Raise (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'calves',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_single_leg_standing_calf_raise_dumbbell',
    'title': 'Single Leg Standing Calf Raise (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'calves',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_single_leg_standing_calf_raise_machine',
    'title': 'Single Leg Standing Calf Raise (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'calves',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_sissy_squat_weighted',
    'title': 'Sissy Squat (Weighted)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Ayaklarınız omuz genişliğinde ve ayak parmaklarınız yukarıda olacak şekilde dik dururken, bir elinizi squat rack\'in kirişlerine tutunmak için, diğer elinizi ise göğsünüzün üzerinde bir tabak tutmak için kullanın. Bu sizin başlangıç ​​pozisyonunuzdur.',
      'Kendinizi tutmak için bir kolunuzu kullanırken, dizlerinizi bükün ve pelvisinizi ve dizlerinizi öne doğru getirerek gövdenizi yavaşça yere doğru indirin. Aşağı inerken nefes alın ve üst ve alt bacaklarınız neredeyse 90 derecelik bir açı oluşturduğunda durun. Bir saniye boyunca esneme pozisyonunu koruyun.',
      'Bir saniyelik tutuşun ardından gövdenizi başlangıç ​​pozisyonuna geri getirmek için uyluk kaslarınızı kullanın. Yukarı doğru hareket ederken nefes verin.',
      'Önerilen sayıda tekrarlayın.'
    ]
  },
  {
    'id': 'ex_sit_up',
    'title': 'Sit Up',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Ayaklarınızı ya hareket etmeyecek bir şeyin altına koyarak ya da bir partnerinizin ayaklarınızı tutmasını sağlayarak yere uzanın. Bacaklarınız dizlerden bükülmelidir.',
      'Ellerinizi başınızın arkasına koyun ve parmaklarınızı kenetleyerek birbirine kilitleyin. Bu başlangıç ​​pozisyonudur.',
      'Üst vücudunuzu, uyluklarınızla hayali bir V şekli oluşturacak şekilde yükseltin. Egzersizin bu kısmını yaparken nefes verin.',
      'Kasılmayı bir saniyeliğine hissettiğinizde, nefes alırken üst vücudunuzu tekrar başlangıç ​​pozisyonuna indirin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_sit_up_weighted',
    'title': 'Sit Up (Weighted)',
    'type': 'bodyweight_weighted',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Ayaklarınızı ya hareket etmeyecek bir şeyin altına koyarak ya da bir partnerinizin ayaklarınızı tutmasını sağlayarak yere uzanın. Bacaklarınız dizlerden bükülmelidir.',
      'Ellerinizi başınızın arkasına koyun ve parmaklarınızı kenetleyerek birbirine kilitleyin. Bu başlangıç ​​pozisyonudur.',
      'Üst vücudunuzu, uyluklarınızla hayali bir V şekli oluşturacak şekilde yükseltin. Egzersizin bu kısmını yaparken nefes verin.',
      'Kasılmayı bir saniyeliğine hissettiğinizde, nefes alırken üst vücudunuzu tekrar başlangıç ​​pozisyonuna indirin.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_skating',
    'title': 'Skating',
    'type': 'duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': [
      'Paten kaymak, kalp-solunum kondisyonunu ve kas dayanıklılığını geliştirmede etkili olabilecek eğlenceli bir aktivitedir. Nispeten iyi bir denge ve koordinasyon gerektirir. Dönme ve durma dahil olmak üzere kaymanın temellerini öğrenmek ve olası yaralanmaları önlemek için koruyucu giysiler giymek gerekir.',
      '30 dakika boyunca rahat bir tempoda kayabilirsiniz. Kardiyo mücadelesi istiyorsanız aralıklı paten yapın; her beş dakikada iki dakika sürat pateni yapın, kalan üç dakikayı iyileşmek için kullanın. 150 lb\'lik bir kişi, tempolu yürüyüşe benzer şekilde, rahat bir tempoda paten yaparak 30 dakikada yaklaşık 175 kalori yakar.'
    ]
  },
  {
    'id': 'ex_ski_erg',
    'title': 'Ski Erg',
    'type': 'distance_duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_skiing',
    'title': 'Skiing',
    'type': 'duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_skullcrusher_barbell',
    'title': 'Skullcrusher (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Yakın bir tutuş kullanarak EZ barı kaldırın ve benchte uzanırken dirsekleriniz içeride olacak şekilde tutun. Kollarınız yere dik olmalıdır. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Üst kolları sabit tutarak, dirseklerin esnemesine izin vererek çubuğu indirin. Hareketin bu kısmını gerçekleştirirken nefes alın. Çubuk doğrudan alnın üstüne geldiğinde duraklayın.',
      'Dirseğinizi uzatarak ve nefes vererek barı başlangıç ​​pozisyonuna kaldırın.',
      'Tekrarlamak.'
    ]
  },
  {
    'id': 'ex_skullcrusher_dumbbell',
    'title': 'Skullcrusher (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': [
      'Yakın bir tutuş kullanarak EZ barı kaldırın ve benchte uzanırken dirsekleriniz içeride olacak şekilde tutun. Kollarınız yere dik olmalıdır. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Üst kolları sabit tutarak, dirseklerin esnemesine izin vererek çubuğu indirin. Hareketin bu kısmını gerçekleştirirken nefes alın. Çubuk doğrudan alnın üstüne geldiğinde duraklayın.',
      'Dirseğinizi uzatarak ve nefes vererek barı başlangıç ​​pozisyonuna kaldırın.',
      'Tekrarlamak.'
    ]
  },
  {
    'id': 'ex_sled_pull',
    'title': 'Sled Pull',
    'type': 'short_distance_weight',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'other',
    'instructions': []
  },
  {
    'id': 'ex_sled_push',
    'title': 'Sled Push',
    'type': 'short_distance_weight',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'other',
    'instructions': [
      'İtme kızağınıza istediğiniz ağırlığı yükleyin.',
      'Atletik bir duruş alın, kollarınız tamamen uzatılmış halde kızağa yaslanın ve tutamaçları kavrayın. Arka zincirinizi güçlendirmek için kalçalarınızı ve dizlerinizi uzatmaya odaklanarak kızağı olabildiğince hızlı itin.'
    ]
  },
  {
    'id': 'ex_snatch',
    'title': 'Snatch',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Halter ayak parmakları ile ayağın geri kalanı arasındaki bağlantının hemen üzerinde olacak şekilde ayaklarınızı omuz genişliğinde bir duruşa yerleştirin.',
      'Avuç içleriniz aşağıya bakacak şekilde, dizlerinizi bükün ve sırtınızı düz tutarak, omuz genişliğinden daha geniş bir kavrama kullanarak çubuğu kavrayın. Kalçalarınızı aşağı indirin ve sanki bir sandalyeye oturacakmış gibi vücudunuzun düştüğünden emin olun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Ayaklarınızla zemini hareketli bir platformmuş gibi itmeye başlayın ve aynı anda halteri bacaklarınıza yakın tutarak kaldırmaya başlayın.',
      'Bar uyluklarınızın ortasına ulaştığında bacaklarınızla zemini itin ve patlayıcı bir hareketle vücudunuzu tam ekstansiyona kadar kaldırın.',
      'Dirseklerinizi yana doğru kaldırırken ve mümkün olduğu kadar uzun süre çubuğun üzerinde tutarken, çubuğu yukarı kaldırırken omuzlarınızı omuz silkme hareketiyle geriye doğru kaldırın.',
      'Şimdi çok hızlı ama güçlü bir hareketle, vücudunuzu kontrol edilebilecek kadar yüksek bir noktaya ulaştığında halterin altına sokmanız ve kollarınızı kilitlerken ve çömelme pozisyonu alırken halteri başınızın üstünde tutarken düşmeniz gerekir.',
      'Kaldırmayı bitirmek için çömelme pozisyonundan yükselerek hareketi sonlandırın. Kaldırmanın sonunda her iki ayak aynı hizada olmalı ve halteri başınızın üzerinde tutacak şekilde kollar tamamen uzatılmış olmalıdır.'
    ]
  },
  {
    'id': 'ex_snowboarding',
    'title': 'Snowboarding',
    'type': 'duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_spider_curl_barbell',
    'title': 'Spider Curl (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Çubuğu vaiz bankının normalde oturacağınız kısmına yerleştirerek başlayın. Halteri dengeli olacak ve düşmeyecek şekilde doğru şekilde hizaladığınızdan emin olun.',
      'Vaiz sırasının ön tarafına gidin (kolların genellikle uzandığı kısım) ve gövdeniz ve karnınız vaiz sırasının ön tarafına bastırılacak şekilde 45 derecelik bir eğimle uzanacak şekilde kendinizi konumlandırın.',
      'Ayaklarınızın (özellikle ayak parmaklarınızın) yere iyi bastığından emin olun ve üst kollarınızı vaiz bankının iç kısmında bulunan pedin üzerine yerleştirin.',
      'Kollarınızı kullanarak halteri sırt üstü bir tutuşla (avuç içleri yukarı bakacak şekilde) yaklaşık omuz genişliğinde veya birbirinden biraz daha yakın olacak şekilde tutun.',
      'Halteri yavaşça yukarı kaldırmaya ve nefes vermeye başlayın. Bisepsleri sıkarken kasılmış pozisyonu bir saniye basılı tutun.',
      'Nefes alırken halteri yavaşça başlangıç ​​pozisyonuna getirmeye başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_spider_curl_dumbbell',
    'title': 'Spider Curl (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': [
      'Çubuğu vaiz bankının normalde oturacağınız kısmına yerleştirerek başlayın. Halteri dengeli olacak ve düşmeyecek şekilde doğru şekilde hizaladığınızdan emin olun.',
      'Vaiz sırasının ön tarafına gidin (kolların genellikle uzandığı kısım) ve gövdeniz ve karnınız vaiz sırasının ön tarafına bastırılacak şekilde 45 derecelik bir eğimle uzanacak şekilde kendinizi konumlandırın.',
      'Ayaklarınızın (özellikle ayak parmaklarınızın) yere iyi bastığından emin olun ve üst kollarınızı vaiz bankının iç kısmında bulunan pedin üzerine yerleştirin.',
      'Kollarınızı kullanarak halteri sırt üstü bir tutuşla (avuç içleri yukarı bakacak şekilde) yaklaşık omuz genişliğinde veya birbirinden biraz daha yakın olacak şekilde tutun.',
      'Halteri yavaşça yukarı kaldırmaya ve nefes vermeye başlayın. Bisepsleri sıkarken kasılmış pozisyonu bir saniye basılı tutun.',
      'Nefes alırken halteri yavaşça başlangıç ​​pozisyonuna getirmeye başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_spiderman',
    'title': 'Spiderman',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_spinning',
    'title': 'Spinning',
    'type': 'duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_split_jerk',
    'title': 'Split Jerk',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Ağırlık omuzların ön tarafında olacak şekilde ayakta durun, dalma ile başlayın. Ayaklarınız doğrudan kalçalarınızın altında olacak şekilde, kalçalarınızı geriye doğru hareket ettirmeden dizlerinizi esnetin.',
      'Sadece hafifçe aşağı inin ve mümkün olduğu kadar güçlü bir şekilde yönü tersine çevirin. Topukların üzerinden geçerek mümkün olduğunca fazla hız ve kuvvet yaratın ve bar omuzlardan ayrılırken başınızı yoldan çektiğinizden emin olun. Ayakların yerden ayrıldığı bu anda, ayakların mümkün olduğu kadar hızlı bir şekilde karşılama pozisyonuna getirilmesi gerekir.',
      'Kısa bir süre içinde ayaklar aktif olarak platforma doğru ilerlemez, sporcunun çıtayı yukarı itme çabası onları aşağıya doğru itecektir. Ayaklar, dizler kısmen bükülü olacak şekilde, bir ayak öne, bir ayak geriye olacak şekilde bölünmüş bir duruşa hareket ettirilmelidir. Çubuğu kollarınız başınızın üstünde kilitlenmiş halde alın.',
      'Ayakları bir araya getirerek ayakta durma pozisyonuna dönün.'
    ]
  },
  {
    'id': 'ex_split_squat_dumbbell',
    'title': 'Split Squat (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_sprints',
    'title': 'Sprints',
    'type': 'distance_duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_squat_band',
    'title': 'Squat (Band)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'resistance_band',
    'instructions': [
      'Bu egzersiz, güvenlik amacıyla en iyi şekilde bir squat rack\'in içinde gerçekleştirilir. Başlamak için önce barı bir raf üzerinde omuz seviyesinin hemen altına ayarlayın. Doğru yükseklik seçilip bar yüklendikten sonra, barın altına girin ve omuzlarınızın arkasını (boynunuzun biraz altına) barın üzerine yerleştirin.',
      'Her iki taraftaki kollarınızı kullanarak çubuğu tutun ve önce bacaklarınızla iterek ve aynı zamanda gövdenizi düzleştirerek raftan kaldırın.',
      'Raftan uzaklaşın ve ayak parmaklarınız hafifçe işaret edecek şekilde bacaklarınızı omuz genişliğinde orta bir duruş kullanarak konumlandırın. Başınızı her zaman dik tutun ve sırtınızı da düz tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır. (Not: Bu tartışmanın amaçları doğrultusunda yukarıda açıklanan ve genel gelişimi hedefleyen orta duruşu kullanacağız; ancak ayak duruşları bölümünde tartışılan üç duruştan herhangi birini seçebilirsiniz).',
      'Başınız yukarıdayken düz bir duruş sergilerken dizlerinizi ve kalçalarınızı bükerek çubuğu yavaşça indirmeye başlayın. Üst bacak ile baldırlar arasındaki açı 90 dereceden biraz az oluncaya kadar aşağı doğru devam edin. Hareketin bu kısmını gerçekleştirirken nefes alın. İpucu: Egzersizi doğru yaptıysanız, dizlerin ön kısmı, ayak parmakları öne dik olacak şekilde hayali bir düz çizgi yapmalıdır. Dizleriniz bu hayali çizgiyi geçiyorsa (eğer ayak parmaklarınızı geçiyorsa) dizinize aşırı baskı uyguluyorsunuz ve egzersiz yanlış yapılmış demektir.',
      'Bacaklarınızı tekrar düzleştirirken ayağınızın topuğuyla zemini iterek nefes verirken çıtayı kaldırmaya başlayın ve başlangıç ​​pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_squat_barbell',
    'title': 'Squat (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Bu egzersiz, güvenlik amacıyla en iyi şekilde bir squat rack\'in içinde gerçekleştirilir. Başlamak için önce barı bir raf üzerinde omuz seviyesinin hemen altına ayarlayın. Doğru yükseklik seçilip bar yüklendikten sonra, barın altına girin ve omuzlarınızın arkasını (boynunuzun biraz altına) barın üzerine yerleştirin.',
      'Her iki taraftaki kollarınızı kullanarak çubuğu tutun ve önce bacaklarınızla iterek ve aynı zamanda gövdenizi düzleştirerek raftan kaldırın.',
      'Raftan uzaklaşın ve ayak parmaklarınız hafifçe işaret edecek şekilde bacaklarınızı omuz genişliğinde orta bir duruş kullanarak konumlandırın. Başınızı her zaman dik tutun ve sırtınızı da düz tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır. (Not: Bu tartışmanın amaçları doğrultusunda yukarıda açıklanan ve genel gelişimi hedefleyen orta duruşu kullanacağız; ancak ayak duruşları bölümünde tartışılan üç duruştan herhangi birini seçebilirsiniz).',
      'Başınız yukarıdayken düz bir duruş sergilerken dizlerinizi ve kalçalarınızı bükerek çubuğu yavaşça indirmeye başlayın. Üst bacak ile baldırlar arasındaki açı 90 dereceden biraz az oluncaya kadar aşağı doğru devam edin. Hareketin bu kısmını gerçekleştirirken nefes alın. İpucu: Egzersizi doğru yaptıysanız, dizlerin ön kısmı, ayak parmakları öne dik olacak şekilde hayali bir düz çizgi yapmalıdır. Dizleriniz bu hayali çizgiyi geçiyorsa (eğer ayak parmaklarınızı geçiyorsa) dizinize aşırı baskı uyguluyorsunuz ve egzersiz yanlış yapılmış demektir.',
      'Bacaklarınızı tekrar düzleştirirken ayağınızın topuğuyla zemini iterek nefes verirken çıtayı kaldırmaya başlayın ve başlangıç ​​pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_squat_bodyweight',
    'title': 'Squat (Bodyweight)',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'none',
    'instructions': [
      'Bu egzersiz, güvenlik amacıyla en iyi şekilde bir squat rack\'in içinde gerçekleştirilir. Başlamak için önce barı bir raf üzerinde omuz seviyesinin hemen altına ayarlayın. Doğru yükseklik seçilip bar yüklendikten sonra, barın altına girin ve omuzlarınızın arkasını (boynunuzun biraz altına) barın üzerine yerleştirin.',
      'Her iki taraftaki kollarınızı kullanarak çubuğu tutun ve önce bacaklarınızla iterek ve aynı zamanda gövdenizi düzleştirerek raftan kaldırın.',
      'Raftan uzaklaşın ve ayak parmaklarınız hafifçe işaret edecek şekilde bacaklarınızı omuz genişliğinde orta bir duruş kullanarak konumlandırın. Başınızı her zaman dik tutun ve sırtınızı da düz tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır. (Not: Bu tartışmanın amaçları doğrultusunda yukarıda açıklanan ve genel gelişimi hedefleyen orta duruşu kullanacağız; ancak ayak duruşları bölümünde tartışılan üç duruştan herhangi birini seçebilirsiniz).',
      'Başınız yukarıdayken düz bir duruş sergilerken dizlerinizi ve kalçalarınızı bükerek çubuğu yavaşça indirmeye başlayın. Üst bacak ile baldırlar arasındaki açı 90 dereceden biraz az oluncaya kadar aşağı doğru devam edin. Hareketin bu kısmını gerçekleştirirken nefes alın. İpucu: Egzersizi doğru yaptıysanız, dizlerin ön kısmı, ayak parmakları öne dik olacak şekilde hayali bir düz çizgi yapmalıdır. Dizleriniz bu hayali çizgiyi geçiyorsa (eğer ayak parmaklarınızı geçiyorsa) dizinize aşırı baskı uyguluyorsunuz ve egzersiz yanlış yapılmış demektir.',
      'Bacaklarınızı tekrar düzleştirirken ayağınızın topuğuyla zemini iterek nefes verirken çıtayı kaldırmaya başlayın ve başlangıç ​​pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_squat_dumbbell',
    'title': 'Squat (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'dumbbell',
    'instructions': [
      'Bu egzersiz, güvenlik amacıyla en iyi şekilde bir squat rack\'in içinde gerçekleştirilir. Başlamak için önce barı bir raf üzerinde omuz seviyesinin hemen altına ayarlayın. Doğru yükseklik seçilip bar yüklendikten sonra, barın altına girin ve omuzlarınızın arkasını (boynunuzun biraz altına) barın üzerine yerleştirin.',
      'Her iki taraftaki kollarınızı kullanarak çubuğu tutun ve önce bacaklarınızla iterek ve aynı zamanda gövdenizi düzleştirerek raftan kaldırın.',
      'Raftan uzaklaşın ve ayak parmaklarınız hafifçe işaret edecek şekilde bacaklarınızı omuz genişliğinde orta bir duruş kullanarak konumlandırın. Başınızı her zaman dik tutun ve sırtınızı da düz tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır. (Not: Bu tartışmanın amaçları doğrultusunda yukarıda açıklanan ve genel gelişimi hedefleyen orta duruşu kullanacağız; ancak ayak duruşları bölümünde tartışılan üç duruştan herhangi birini seçebilirsiniz).',
      'Başınız yukarıdayken düz bir duruş sergilerken dizlerinizi ve kalçalarınızı bükerek çubuğu yavaşça indirmeye başlayın. Üst bacak ile baldırlar arasındaki açı 90 dereceden biraz az oluncaya kadar aşağı doğru devam edin. Hareketin bu kısmını gerçekleştirirken nefes alın. İpucu: Egzersizi doğru yaptıysanız, dizlerin ön kısmı, ayak parmakları öne dik olacak şekilde hayali bir düz çizgi yapmalıdır. Dizleriniz bu hayali çizgiyi geçiyorsa (eğer ayak parmaklarınızı geçiyorsa) dizinize aşırı baskı uyguluyorsunuz ve egzersiz yanlış yapılmış demektir.',
      'Bacaklarınızı tekrar düzleştirirken ayağınızın topuğuyla zemini iterek nefes verirken çıtayı kaldırmaya başlayın ve başlangıç ​​pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_squat_machine',
    'title': 'Squat (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'machine',
    'instructions': [
      'Bu egzersiz, güvenlik amacıyla en iyi şekilde bir squat rack\'in içinde gerçekleştirilir. Başlamak için önce barı bir raf üzerinde omuz seviyesinin hemen altına ayarlayın. Doğru yükseklik seçilip bar yüklendikten sonra, barın altına girin ve omuzlarınızın arkasını (boynunuzun biraz altına) barın üzerine yerleştirin.',
      'Her iki taraftaki kollarınızı kullanarak çubuğu tutun ve önce bacaklarınızla iterek ve aynı zamanda gövdenizi düzleştirerek raftan kaldırın.',
      'Raftan uzaklaşın ve ayak parmaklarınız hafifçe işaret edecek şekilde bacaklarınızı omuz genişliğinde orta bir duruş kullanarak konumlandırın. Başınızı her zaman dik tutun ve sırtınızı da düz tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır. (Not: Bu tartışmanın amaçları doğrultusunda yukarıda açıklanan ve genel gelişimi hedefleyen orta duruşu kullanacağız; ancak ayak duruşları bölümünde tartışılan üç duruştan herhangi birini seçebilirsiniz).',
      'Başınız yukarıdayken düz bir duruş sergilerken dizlerinizi ve kalçalarınızı bükerek çubuğu yavaşça indirmeye başlayın. Üst bacak ile baldırlar arasındaki açı 90 dereceden biraz az oluncaya kadar aşağı doğru devam edin. Hareketin bu kısmını gerçekleştirirken nefes alın. İpucu: Egzersizi doğru yaptıysanız, dizlerin ön kısmı, ayak parmakları öne dik olacak şekilde hayali bir düz çizgi yapmalıdır. Dizleriniz bu hayali çizgiyi geçiyorsa (eğer ayak parmaklarınızı geçiyorsa) dizinize aşırı baskı uyguluyorsunuz ve egzersiz yanlış yapılmış demektir.',
      'Bacaklarınızı tekrar düzleştirirken ayağınızın topuğuyla zemini iterek nefes verirken çıtayı kaldırmaya başlayın ve başlangıç ​​pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_squat_smith_machine',
    'title': 'Squat (Smith Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'machine',
    'instructions': [
      'Bu egzersiz, güvenlik amacıyla en iyi şekilde bir squat rack\'in içinde gerçekleştirilir. Başlamak için önce barı bir raf üzerinde omuz seviyesinin hemen altına ayarlayın. Doğru yükseklik seçilip bar yüklendikten sonra, barın altına girin ve omuzlarınızın arkasını (boynunuzun biraz altına) barın üzerine yerleştirin.',
      'Her iki taraftaki kollarınızı kullanarak çubuğu tutun ve önce bacaklarınızla iterek ve aynı zamanda gövdenizi düzleştirerek raftan kaldırın.',
      'Raftan uzaklaşın ve ayak parmaklarınız hafifçe işaret edecek şekilde bacaklarınızı omuz genişliğinde orta bir duruş kullanarak konumlandırın. Başınızı her zaman dik tutun ve sırtınızı da düz tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır. (Not: Bu tartışmanın amaçları doğrultusunda yukarıda açıklanan ve genel gelişimi hedefleyen orta duruşu kullanacağız; ancak ayak duruşları bölümünde tartışılan üç duruştan herhangi birini seçebilirsiniz).',
      'Başınız yukarıdayken düz bir duruş sergilerken dizlerinizi ve kalçalarınızı bükerek çubuğu yavaşça indirmeye başlayın. Üst bacak ile baldırlar arasındaki açı 90 dereceden biraz az oluncaya kadar aşağı doğru devam edin. Hareketin bu kısmını gerçekleştirirken nefes alın. İpucu: Egzersizi doğru yaptıysanız, dizlerin ön kısmı, ayak parmakları öne dik olacak şekilde hayali bir düz çizgi yapmalıdır. Dizleriniz bu hayali çizgiyi geçiyorsa (eğer ayak parmaklarınızı geçiyorsa) dizinize aşırı baskı uyguluyorsunuz ve egzersiz yanlış yapılmış demektir.',
      'Bacaklarınızı tekrar düzleştirirken ayağınızın topuğuyla zemini iterek nefes verirken çıtayı kaldırmaya başlayın ve başlangıç ​​pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_squat_suspension',
    'title': 'Squat (Suspension)',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'suspension',
    'instructions': [
      'Bu egzersiz, güvenlik amacıyla en iyi şekilde bir squat rack\'in içinde gerçekleştirilir. Başlamak için önce barı bir raf üzerinde omuz seviyesinin hemen altına ayarlayın. Doğru yükseklik seçilip bar yüklendikten sonra, barın altına girin ve omuzlarınızın arkasını (boynunuzun biraz altına) barın üzerine yerleştirin.',
      'Her iki taraftaki kollarınızı kullanarak çubuğu tutun ve önce bacaklarınızla iterek ve aynı zamanda gövdenizi düzleştirerek raftan kaldırın.',
      'Raftan uzaklaşın ve ayak parmaklarınız hafifçe işaret edecek şekilde bacaklarınızı omuz genişliğinde orta bir duruş kullanarak konumlandırın. Başınızı her zaman dik tutun ve sırtınızı da düz tutun. Bu sizin başlangıç ​​pozisyonunuz olacaktır. (Not: Bu tartışmanın amaçları doğrultusunda yukarıda açıklanan ve genel gelişimi hedefleyen orta duruşu kullanacağız; ancak ayak duruşları bölümünde tartışılan üç duruştan herhangi birini seçebilirsiniz).',
      'Başınız yukarıdayken düz bir duruş sergilerken dizlerinizi ve kalçalarınızı bükerek çubuğu yavaşça indirmeye başlayın. Üst bacak ile baldırlar arasındaki açı 90 dereceden biraz az oluncaya kadar aşağı doğru devam edin. Hareketin bu kısmını gerçekleştirirken nefes alın. İpucu: Egzersizi doğru yaptıysanız, dizlerin ön kısmı, ayak parmakları öne dik olacak şekilde hayali bir düz çizgi yapmalıdır. Dizleriniz bu hayali çizgiyi geçiyorsa (eğer ayak parmaklarınızı geçiyorsa) dizinize aşırı baskı uyguluyorsunuz ve egzersiz yanlış yapılmış demektir.',
      'Bacaklarınızı tekrar düzleştirirken ayağınızın topuğuyla zemini iterek nefes verirken çıtayı kaldırmaya başlayın ve başlangıç ​​pozisyonuna dönün.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_squat_row',
    'title': 'Squat Row',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_stair_machine_floors',
    'title': 'Stair Machine (Floors)',
    'type': 'floors_duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_stair_machine_steps',
    'title': 'Stair Machine (Steps)',
    'type': 'steps_duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_standing_cable_glute_kickbacks',
    'title': 'Standing Cable Glute Kickbacks',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_standing_calf_raise',
    'title': 'Standing Calf Raise',
    'type': 'reps_only',
    'primary_muscle_group': 'calves',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_standing_calf_raise_barbell',
    'title': 'Standing Calf Raise (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'calves',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_standing_calf_raise_dumbbell',
    'title': 'Standing Calf Raise (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'calves',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_standing_calf_raise_machine',
    'title': 'Standing Calf Raise (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'calves',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_standing_calf_raise_smith',
    'title': 'Standing Calf Raise (Smith)',
    'type': 'weight_reps',
    'primary_muscle_group': 'calves',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_standing_leg_curls',
    'title': 'Standing Leg Curls',
    'type': 'weight_reps',
    'primary_muscle_group': 'hamstrings',
    'secondary_muscle_groups': [
      'calves'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_standing_military_press_barbell',
    'title': 'Standing Military Press (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'triceps'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Çömelme rafına göğüs hizasında bir halter yerleştirerek başlayın. Ağırlıkları seçtikten sonra, halteri pronasyonlu (avuç içleri öne bakacak şekilde) bir tutuş kullanarak kavrayın. Barı omuz genişliğinden daha geniş bir şekilde birbirinden ayırdığınızdan emin olun.',
      'Dizlerinizi hafifçe bükün ve halteri köprücük kemiğinizin üzerine yerleştirin. Halterinizi göğsünüzün üzerinde tutarak yukarı kaldırın. Bir adım geri atın ve ayaklarınızı omuz genişliğinde birbirinden ayırın.',
      'Doğru kavrama uzunluğuna sahip halteri aldığınızda, kollarınızı kilitleyerek halteri başınızın üzerine kaldırın. Omuz hizasında ve başınızın biraz önünde tutun. Bu sizin başlangıç ​​pozisyonunuzdur.',
      'Nefes alırken çubuğu yavaşça köprücük kemiğine doğru indirin.',
      'Nefes verirken barı tekrar başlangıç ​​pozisyonuna kaldırın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_standing_y_raise_cable',
    'title': 'Standing Y Raise (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'upper_back'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_step_up',
    'title': 'Step Up',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'other',
    'instructions': []
  },
  {
    'id': 'ex_sternum_pull_up_gironda',
    'title': 'Sternum Pull up (Gironda)',
    'type': 'reps_only',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_straight_arm_lat_pulldown_cable',
    'title': 'Straight Arm Lat Pulldown (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'triceps'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_straight_leg_deadlift',
    'title': 'Straight Leg Deadlift',
    'type': 'weight_reps',
    'primary_muscle_group': 'hamstrings',
    'secondary_muscle_groups': [
      'glutes',
      'lower_back',
      'upper_back',
      'lats',
      'traps'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_stretching',
    'title': 'Stretching',
    'type': 'duration',
    'primary_muscle_group': 'other',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_suitcase_carry_dumbbell',
    'title': 'Suitcase Carry (Dumbbell)',
    'type': 'short_distance_weight',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_sumo_deadlift',
    'title': 'Sumo Deadlift',
    'type': 'weight_reps',
    'primary_muscle_group': 'glutes',
    'secondary_muscle_groups': [
      'hamstrings',
      'quadriceps',
      'adductors',
      'lower_back',
      'upper_back',
      'lats',
      'traps'
    ],
    'equipment': 'barbell',
    'instructions': [
      'Yere yüklenmiş bir çubukla başlayın. Bar ayağın ortasıyla kesişecek şekilde bara yaklaşın. Ayaklar yakalara yakın, çok geniş ayarlanmalıdır. Çubuğu kavramak için kalçalarınızı bükün. Kollar doğrudan omuzların altında, bacakların içinde olmalıdır ve pronasyonlu tutuş, karışık tutuş veya kancalı tutuş kullanabilirsiniz. Omuzlarınızı gevşetin, bu da aslında kollarınızı uzatır.',
      'Nefes alın ve kalçalarınızı indirin, başınız göğsünüz yukarıda olacak şekilde ileriye bakın. Ağırlığınızı ayaklarınızın arka yarısına vererek, ayaklarınızı birbirinden ayırarak zeminde ilerleyin. Kalça ve diz boyunca uzanın.',
      'Bar dizlerin arasından geçerken geriye yaslanın ve kalçalarınızı bara doğru iterek kürek kemiklerinizi birbirine doğru çekin.',
      'Kalçalarınızı bükerek ve aşağıya doğru ağırlığı kontrol ederek ağırlığı yere verin.'
    ]
  },
  {
    'id': 'ex_sumo_squat',
    'title': 'Sumo Squat',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'adductors',
      'hamstrings'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_sumo_squat_barbell',
    'title': 'Sumo Squat (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes',
      'adductors'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_sumo_squat_dumbbell',
    'title': 'Sumo Squat (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'adductors',
      'hamstrings'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_sumo_squat_kettlebell',
    'title': 'Sumo Squat (Kettlebell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'adductors',
      'hamstrings'
    ],
    'equipment': 'kettlebell',
    'instructions': []
  },
  {
    'id': 'ex_superman',
    'title': 'Superman',
    'type': 'reps_only',
    'primary_muscle_group': 'lower_back',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'none',
    'instructions': [
      'Başlamak için yere veya egzersiz minderine düz ve yüzüstü uzanın. Kollarınız önünüzde tamamen uzatılmalıdır. Bu başlangıç ​​pozisyonudur.',
      'Eş zamanlı olarak kollarınızı, bacaklarınızı ve göğsünüzü yerden kaldırın ve bu kasılmayı 2 saniye boyunca tutun. İpucu: Bu egzersizden en iyi sonuçları almak için belinizin alt kısmını sıkın. Bu hareket sırasında nefes vermeyi unutmayın. Not: Sözleşmeli pozisyonu tutarken, uçarken süpermen gibi görünmelisiniz.',
      'Nefes alırken kollarınızı, bacaklarınızı ve göğsünüzü yavaşça başlangıç ​​pozisyonuna indirmeye başlayın.',
      'Programınızda belirtilen önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_swimming',
    'title': 'Swimming',
    'type': 'distance_duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_t_bar_row',
    'title': 'T Bar Row',
    'type': 'weight_reps',
    'primary_muscle_group': 'upper_back',
    'secondary_muscle_groups': [
      'lats',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_thruster_barbell',
    'title': 'Thruster (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'İki kettlebell\'i omuzlarınıza doğru temizleyin. Kettlebell\'leri omuzlarınıza doğru çekerken bacaklarınızın ve kalçalarınızın arasından uzanarak kettlebell\'leri omuzlarınıza doğru temizleyin. Bunu yaparken bileklerinizi döndürün. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Kalçalarınızı ve dizlerinizi bükerek, kalçalarınızı bacaklarınızın arasına indirerek çömelmeye başlayın. Mümkün olduğu kadar alçalırken sırtınızı dik tutun.',
      'Alt kısımda, yönünüzü tersine çevirin ve dizlerinizi ve kalçalarınızı uzatarak, topuklarınızın üzerinden geçerek çömelin. Bunu yaparken, ağırlıkları yukarı doğru itmeye yardımcı olmak için çömelme hareketinden gelen momentumu kullanarak kollarınızı düz bir şekilde yukarı doğru uzatarak her iki kettlebell\'i de başınızın üstüne bastırın.',
      'Bir sonraki tekrara başladığınızda ağırlıkları omuzlarınıza geri verin.'
    ]
  },
  {
    'id': 'ex_thruster_kettlebell',
    'title': 'Thruster (Kettlebell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'kettlebell',
    'instructions': [
      'İki kettlebell\'i omuzlarınıza doğru temizleyin. Kettlebell\'leri omuzlarınıza doğru çekerken bacaklarınızın ve kalçalarınızın arasından uzanarak kettlebell\'leri omuzlarınıza doğru temizleyin. Bunu yaparken bileklerinizi döndürün. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Kalçalarınızı ve dizlerinizi bükerek, kalçalarınızı bacaklarınızın arasına indirerek çömelmeye başlayın. Mümkün olduğu kadar alçalırken sırtınızı dik tutun.',
      'Alt kısımda, yönünüzü tersine çevirin ve dizlerinizi ve kalçalarınızı uzatarak, topuklarınızın üzerinden geçerek çömelin. Bunu yaparken, ağırlıkları yukarı doğru itmeye yardımcı olmak için çömelme hareketinden gelen momentumu kullanarak kollarınızı düz bir şekilde yukarı doğru uzatarak her iki kettlebell\'i de başınızın üstüne bastırın.',
      'Bir sonraki tekrara başladığınızda ağırlıkları omuzlarınıza geri verin.'
    ]
  },
  {
    'id': 'ex_toe_touch',
    'title': 'Toe Touch',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_toes_to_bar',
    'title': 'Toes to Bar',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_torso_rotation',
    'title': 'Torso Rotation',
    'type': 'weight_reps',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'İki elinizle bir egzersiz topunu tutarak dik durun. Top önünüzde olacak şekilde kollarınızı uzatın. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Hareket ederken gözlerinizi toptan ayırmadan gövdenizi bir tarafa çevirin. Şimdi ters yöne dönün. 10-20 tekrar için tekrarlayın.'
    ]
  },
  {
    'id': 'ex_treadmill',
    'title': 'Treadmill',
    'type': 'distance_duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_triceps_dip',
    'title': 'Triceps Dip',
    'type': 'reps_only',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [
      'chest',
      'shoulders'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_triceps_dip_assisted',
    'title': 'Triceps Dip (Assisted)',
    'type': 'bodyweight_assisted',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [
      'chest',
      'shoulders'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_triceps_dip_weighted',
    'title': 'Triceps Dip (Weighted)',
    'type': 'bodyweight_weighted',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [
      'chest',
      'shoulders'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_triceps_extension_barbell',
    'title': 'Triceps Extension (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'barbell',
    'instructions': [
      'Koltuğu uygun yüksekliğe ayarlayın ve ağırlık seçiminizi yapın. Üst kollarınızı pedlere yaslayın ve tutamaçları kavrayın. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Hareketi dirseğinizi uzatarak, alt kolunuzu üst kolunuzdan uzağa doğru çekerek gerçekleştirin.',
      'Hareketin sonunda duraklayın ve ağırlığı yavaşça başlangıç ​​pozisyonuna getirin.',
      'Çalışılan kaslardaki gerilimi korumak için set tamamlanana kadar ağırlığı sonuna kadar geri vermekten kaçının.'
    ]
  },
  {
    'id': 'ex_triceps_extension_cable',
    'title': 'Triceps Extension (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Koltuğu uygun yüksekliğe ayarlayın ve ağırlık seçiminizi yapın. Üst kollarınızı pedlere yaslayın ve tutamaçları kavrayın. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Hareketi dirseğinizi uzatarak, alt kolunuzu üst kolunuzdan uzağa doğru çekerek gerçekleştirin.',
      'Hareketin sonunda duraklayın ve ağırlığı yavaşça başlangıç ​​pozisyonuna getirin.',
      'Çalışılan kaslardaki gerilimi korumak için set tamamlanana kadar ağırlığı sonuna kadar geri vermekten kaçının.'
    ]
  },
  {
    'id': 'ex_triceps_extension_dumbbell',
    'title': 'Triceps Extension (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': [
      'Koltuğu uygun yüksekliğe ayarlayın ve ağırlık seçiminizi yapın. Üst kollarınızı pedlere yaslayın ve tutamaçları kavrayın. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Hareketi dirseğinizi uzatarak, alt kolunuzu üst kolunuzdan uzağa doğru çekerek gerçekleştirin.',
      'Hareketin sonunda duraklayın ve ağırlığı yavaşça başlangıç ​​pozisyonuna getirin.',
      'Çalışılan kaslardaki gerilimi korumak için set tamamlanana kadar ağırlığı sonuna kadar geri vermekten kaçının.'
    ]
  },
  {
    'id': 'ex_triceps_extension_machine',
    'title': 'Triceps Extension (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Koltuğu uygun yüksekliğe ayarlayın ve ağırlık seçiminizi yapın. Üst kollarınızı pedlere yaslayın ve tutamaçları kavrayın. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Hareketi dirseğinizi uzatarak, alt kolunuzu üst kolunuzdan uzağa doğru çekerek gerçekleştirin.',
      'Hareketin sonunda duraklayın ve ağırlığı yavaşça başlangıç ​​pozisyonuna getirin.',
      'Çalışılan kaslardaki gerilimi korumak için set tamamlanana kadar ağırlığı sonuna kadar geri vermekten kaçının.'
    ]
  },
  {
    'id': 'ex_triceps_extension_suspension',
    'title': 'Triceps Extension (Suspension)',
    'type': 'reps_only',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'suspension',
    'instructions': [
      'Koltuğu uygun yüksekliğe ayarlayın ve ağırlık seçiminizi yapın. Üst kollarınızı pedlere yaslayın ve tutamaçları kavrayın. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Hareketi dirseğinizi uzatarak, alt kolunuzu üst kolunuzdan uzağa doğru çekerek gerçekleştirin.',
      'Hareketin sonunda duraklayın ve ağırlığı yavaşça başlangıç ​​pozisyonuna getirin.',
      'Çalışılan kaslardaki gerilimi korumak için set tamamlanana kadar ağırlığı sonuna kadar geri vermekten kaçının.'
    ]
  },
  {
    'id': 'ex_triceps_kickback_cable',
    'title': 'Triceps Kickback (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_triceps_kickback_dumbbell',
    'title': 'Triceps Kickback (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_triceps_pressdown',
    'title': 'Triceps Pressdown',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_triceps_pushdown',
    'title': 'Triceps Pushdown',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': [
      'Düz veya açılı bir çubuğu yüksek bir makaraya takın ve omuz genişliğinde üstten (avuç içleri aşağı bakacak şekilde) kavrayın.',
      'Gövde düz ve öne doğru çok küçük bir eğimle dik dururken, üst kolları vücudunuza yakın ve yere dik olacak şekilde getirin. Barı tutarken ön kollar makaraya doğru bakmalıdır. Bu sizin başlangıç ​​pozisyonunuzdur.',
      'Trisepsi kullanarak, barı uyluklarınızın ön kısmına değene ve kollar yere dik olarak tamamen uzatılıncaya kadar aşağı indirin. Üst kollar daima gövdenizin yanında sabit kalmalı ve yalnızca önkollar hareket etmelidir. Bu hareketi yaparken nefes verin.',
      'Büzülme pozisyonunda ikinci kez kaldıktan sonra çubuğu yavaşça başlangıç ​​noktasına getirin. Bu adımı gerçekleştirirken nefes alın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_triceps_rope_pushdown',
    'title': 'Triceps Rope Pushdown',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_upright_row_barbell',
    'title': 'Upright Row (Barbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'traps',
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_upright_row_cable',
    'title': 'Upright Row (Cable)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'traps',
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_upright_row_dumbbell',
    'title': 'Upright Row (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'shoulders',
    'secondary_muscle_groups': [
      'traps',
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_v_up',
    'title': 'V Up',
    'type': 'reps_only',
    'primary_muscle_group': 'abdominals',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_vertical_traction_machine',
    'title': 'Vertical Traction (Machine)',
    'type': 'weight_reps',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_waiter_curl_dumbbell',
    'title': 'Waiter Curl (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_walking',
    'title': 'Walking',
    'type': 'distance_duration',
    'primary_muscle_group': 'cardio',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_walking_lunge',
    'title': 'Walking Lunge',
    'type': 'reps_only',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'none',
    'instructions': [
      'Ayaklarınız omuz genişliğinde açık ve sırtınızın üst kısmında bir halterle ayakta durmaya başlayın.',
      'Kalçalarınızı düşürmek için dizlerinizi bükerek tek ayağınızla öne doğru adım atın. Arka diziniz neredeyse yere değene kadar alçalın. Duruşunuz dik kalmalı ve ön diziniz ön ayağınızın üzerinde kalmalıdır.',
      'Öndeki ayağınızın topuğundan geçin ve kendinizi yukarı kaldırmak için her iki dizinizi de uzatın.',
      'Arka ayağınızla ileri doğru adım atın ve hamleyi karşı bacakta da tekrarlayın.'
    ]
  },
  {
    'id': 'ex_walking_lunge_dumbbell',
    'title': 'Walking Lunge (Dumbbell)',
    'type': 'short_distance_weight',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'glutes',
      'hamstrings'
    ],
    'equipment': 'dumbbell',
    'instructions': [
      'Ayaklarınız omuz genişliğinde açık ve sırtınızın üst kısmında bir halterle ayakta durmaya başlayın.',
      'Kalçalarınızı düşürmek için dizlerinizi bükerek tek ayağınızla öne doğru adım atın. Arka diziniz neredeyse yere değene kadar alçalın. Duruşunuz dik kalmalı ve ön diziniz ön ayağınızın üzerinde kalmalıdır.',
      'Öndeki ayağınızın topuğundan geçin ve kendinizi yukarı kaldırmak için her iki dizinizi de uzatın.',
      'Arka ayağınızla ileri doğru adım atın ve hamleyi karşı bacakta da tekrarlayın.'
    ]
  },
  {
    'id': 'ex_walking_lunge_sandbag',
    'title': 'Walking Lunge (Sandbag)',
    'type': 'short_distance_weight',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes'
    ],
    'equipment': 'other',
    'instructions': [
      'Ayaklarınız omuz genişliğinde açık ve sırtınızın üst kısmında bir halterle ayakta durmaya başlayın.',
      'Kalçalarınızı düşürmek için dizlerinizi bükerek tek ayağınızla öne doğru adım atın. Arka diziniz neredeyse yere değene kadar alçalın. Duruşunuz dik kalmalı ve ön diziniz ön ayağınızın üzerinde kalmalıdır.',
      'Öndeki ayağınızın topuğundan geçin ve kendinizi yukarı kaldırmak için her iki dizinizi de uzatın.',
      'Arka ayağınızla ileri doğru adım atın ve hamleyi karşı bacakta da tekrarlayın.'
    ]
  },
  {
    'id': 'ex_wall_ball',
    'title': 'Wall Ball',
    'type': 'weight_reps',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'other',
    'instructions': []
  },
  {
    'id': 'ex_wall_sit',
    'title': 'Wall Sit',
    'type': 'duration',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'abdominals'
    ],
    'equipment': 'other',
    'instructions': []
  },
  {
    'id': 'ex_warm_up',
    'title': 'Warm Up',
    'type': 'duration',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_wide_pull_up',
    'title': 'Wide Pull Up',
    'type': 'reps_only',
    'primary_muscle_group': 'lats',
    'secondary_muscle_groups': [
      'upper_back',
      'biceps',
      'forearms'
    ],
    'equipment': 'machine',
    'instructions': []
  },
  {
    'id': 'ex_wide_elbow_triceps_press_dumbbell',
    'title': 'Wide-Elbow Triceps Press (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'triceps',
    'secondary_muscle_groups': [
      'chest',
      'shoulders'
    ],
    'equipment': 'dumbbell',
    'instructions': []
  },
  {
    'id': 'ex_wrist_roller',
    'title': 'Wrist Roller',
    'type': 'weight_reps',
    'primary_muscle_group': 'forearms',
    'secondary_muscle_groups': [
      'shoulders'
    ],
    'equipment': 'machine',
    'instructions': [
      'Başlamak için, pronasyonlu bir tutuş kullanarak (avuç içleri aşağı bakacak şekilde) bir bilek rulosunu tutarak dik durun. Ayaklarınız omuz genişliğinde açık olmalıdır.',
      'Her iki kolu da tamamen uzayıncaya ve önünüzdeki zemine paralel olana kadar yavaşça kaldırın. Not: Halatın silindirin etrafına sarılmadığından emin olun. Ön kollar hariç tüm vücudunuz sabit olmalıdır. Bu başlangıç ​​pozisyonudur.',
      'Halatı silindirin etrafında yuvarlayarak ağırlığı çubuğa kadar getirmek için bir bileği yukarı doğru hareket ettirin.',
      'Ağırlık çubuğa ulaştığında, ağırlık başlangıç ​​pozisyonuna ulaşana kadar bileği aşağı doğru hareket ettirerek ağırlığı yavaşça geriye indirmeye başlayın.',
      'Programınızda belirtilen tekrar sayısı kadar tekrarlayın.'
    ]
  },
  {
    'id': 'ex_yoga',
    'title': 'Yoga',
    'type': 'duration',
    'primary_muscle_group': 'full_body',
    'secondary_muscle_groups': [],
    'equipment': 'none',
    'instructions': []
  },
  {
    'id': 'ex_zercher_squat',
    'title': 'Zercher Squat',
    'type': 'weight_reps',
    'primary_muscle_group': 'quadriceps',
    'secondary_muscle_groups': [
      'hamstrings',
      'glutes',
      'biceps'
    ],
    'equipment': 'barbell',
    'instructions': []
  },
  {
    'id': 'ex_zottman_curl_dumbbell',
    'title': 'Zottman Curl (Dumbbell)',
    'type': 'weight_reps',
    'primary_muscle_group': 'biceps',
    'secondary_muscle_groups': [
      'forearms'
    ],
    'equipment': 'dumbbell',
    'instructions': [
      'Gövdeniz dik olacak şekilde ayağa kalkın ve her iki elinizde de kol uzunluğunda birer dambıl tutun. Dirsekler gövdeye yakın olmalıdır.',
      'Avuç içlerinizin birbirine baktığından emin olun. Bu sizin başlangıç ​​pozisyonunuz olacaktır.',
      'Üst kolu sabit tutarken ağırlıkları kıvırın ve nefes verirken bicepslerinizi kasın. Yalnızca önkollar hareket etmelidir. Bileğiniz, supinasyonda (avuç içi yukarı) bir tutuşa sahip olacak şekilde dönmelidir. Bisepsleriniz tamamen kasılana ve dambıllar omuz hizasına gelene kadar harekete devam edin.',
      'Bisepsleri sıkarken kasılmış pozisyonu bir saniye basılı tutun.',
      'Şimdi kasılmış pozisyonda, başparmağınız serçe parmağınızdan daha yüksek bir pozisyonda olacak şekilde pronasyona (avuç içleriniz aşağıya bakacak şekilde) tutunana kadar bileğinizi döndürün.',
      'Pronasyon tutuşunu kullanarak dambılları yavaşça geri indirmeye başlayın.',
      'Dambıllar uyluklarınızı kapatırken, nötr tutuşa (avuç içleriniz vücudunuza dönük) geri dönecek şekilde bileğinizi döndürmeye başlayın.',
      'Önerilen tekrar sayısı kadar tekrarlayın.'
    ]
  }
];

declare global {
  var __gymExercisesSeeded: boolean | undefined;
}

export function ensureSeedExercises(db: SqliteDatabase): void {
  if (globalThis.__gymExercisesSeeded) {
    const cntRow = db.prepare('SELECT COUNT(*) AS cnt FROM exercise_templates').get();
    if (Number(cntRow?.cnt ?? 0) > 0) return;
  }

  const existingRow = db.prepare('SELECT COUNT(*) AS cnt FROM exercise_templates').get();
  if (Number(existingRow?.cnt ?? 0) > 0) {
    globalThis.__gymExercisesSeeded = true;
    return;
  }

  const now = new Date().toISOString();
  const insert = db.prepare(
    `INSERT OR IGNORE INTO exercise_templates
      (id, title, type, primary_muscle_group, secondary_muscle_groups, equipment, is_custom, is_archived, thumbnail_url, local_image, video_url, local_video, description, instructions, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, 0, NULL, NULL, NULL, NULL, NULL, ?, ?)`
  );

  for (const ex of SEED_EXERCISES) {
    insert.run(
      ex.id,
      ex.title,
      ex.type,
      ex.primary_muscle_group,
      JSON.stringify(ex.secondary_muscle_groups),
      ex.equipment,
      JSON.stringify(ex.instructions),
      now
    );
  }
  globalThis.__gymExercisesSeeded = true;
}
