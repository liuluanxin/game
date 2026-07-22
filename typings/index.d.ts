interface IAppOption {
  globalData: {
    cloudEnvId: string;
  };
}

declare namespace WechatMiniprogram {
  interface IAnyObject {
    [key: string]: any;
  }
}

declare const wx: WechatMiniprogram.Wx;
declare function App<T extends WechatMiniprogram.IAnyObject>(options: WechatMiniprogram.App.Options<T>): void;
declare function Page<TData extends WechatMiniprogram.IAnyObject, TCustom extends WechatMiniprogram.IAnyObject>(
  options: WechatMiniprogram.Page.Options<TData, TCustom>,
): void;
declare function Component<TData extends WechatMiniprogram.IAnyObject, TProperty extends WechatMiniprogram.IAnyObject, TMethod extends WechatMiniprogram.MethodOption>(
  options: WechatMiniprogram.Component.Options<TData, TProperty, TMethod>,
): void;
declare function getApp<T = IAppOption>(): T;
declare function getCurrentPages(): WechatMiniprogram.Page.Instance<WechatMiniprogram.IAnyObject, WechatMiniprogram.IAnyObject>[];
