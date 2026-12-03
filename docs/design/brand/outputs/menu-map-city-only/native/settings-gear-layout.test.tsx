import React from 'react';
import {expect,test} from '@jest/globals';
import {render,screen,within} from '@testing-library/react-native';
import {StyleSheet} from 'react-native';
import {HomeMapMenu} from '../../../../../../components/city-map-menu';

test('settings gear and caption share a horizontal ribbon row',async()=>{
  await render(<HomeMapMenu width={360} locale="be" onSelect={()=>{}}/>);
  const ribbon=screen.getByTestId('city-menu-ribbon-kudy',{includeHiddenElements:true});
  const caption=within(ribbon).getByText('Налады',{includeHiddenElements:true});
  const image=ribbon.queryAll(node=>node.type==='Image')[0];
  expect(image).toBeDefined();
  expect(image.parent).toBe(caption.parent);
  expect(StyleSheet.flatten(image.parent!.props.style).flexDirection).toBe('row');
});
