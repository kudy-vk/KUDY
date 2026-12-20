import React from 'react';
import {expect,jest,test} from '@jest/globals';
import {render,screen,within} from '@testing-library/react-native';
import {HomeMapMenu} from '../../city-map-menu';

jest.mock('../../../assets/settings-gear.png',()=>({uri:'accepted-settings-gear'}));

test('issue 537: accepted gear.png is rendered with the Налады caption in the production settings ribbon',async()=>{
  const gear=require('../../../assets/settings-gear.png');
  await render(<HomeMapMenu width={360} locale="be" onSelect={()=>{}}/>);
  const settings=screen.getByTestId('city-menu-ribbon-kudy',{includeHiddenElements:true});
  expect(within(settings).getByText('Налады',{includeHiddenElements:true})).toBeTruthy();
  const images=settings.queryAll(node=>node.type==='Image');
  expect(images.map(image=>image.props.source)).toContainEqual(gear);
  for(const id of ['nearby','guides','discovery','reserve-1']) {
    const ribbon=screen.getByTestId(`city-menu-ribbon-${id}`,{includeHiddenElements:true});
    expect(ribbon.queryAll(node=>node.type==='Image').map(image=>image.props.source)).not.toContainEqual(gear);
  }
});
