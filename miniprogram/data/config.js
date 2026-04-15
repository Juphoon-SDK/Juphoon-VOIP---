import {
  isWmpf
} from '../const'

const config = {
  modelId: 'your model id',
  appKey: 'your juphoon appkey',
  appId: 'your wechat appid',
}

if (isWmpf && !config.sn) {
  config.sn = wmpf.getDeviceSerialNumberSync().serialNumber
}

export default config