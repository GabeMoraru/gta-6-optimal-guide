/* Which section the Story tab shows. It stays picked while the app is open (switching tabs and back); tests set it. */
export type StorySection = 'story' | 'ending' | 'money' | 'tips';
export const STORY_SECTIONS: {name: StorySection; label: string}[] = [
  {name: 'story', label: 'Story'},
  {name: 'ending', label: 'Ending'},
  {name: 'money', label: 'Money'},
  {name: 'tips', label: 'Tips'},
];
export const storySection = $state({section: 'story' as StorySection});
