## 5151BUY-Storefront预览

![店铺预览](https://vendure.io/_next/image?url=https%3A%2F%2Fhub.vendure.io%3A443%2Fassets%2Fpreview%2F64%2Fshop_aexol_com_home__preview.png&w=2048&q=75)

## 5151BUY-Backend

要使用此店面，需要本地运行 5151BUY-Backend 商店（要求 Vendure V2）。可以运行本地实例，也可使用公开演示服务。包含 MinIO、Postgres、SMTP 的演示后端在此仓库：[aexol-shop-backend](https://github.com/aexol-studio/aexol-shop-backend)。

<br />

> [!IMPORTANT]
> 为获得最佳演示体验，请对 Vendure 服务器做以下修改：
> 
> - 新增 `all` 与 `search` 两个 collection，均应包含所有商品（礼品卡、运输保护等例外除外）。
> - 库存显示为数字值而非枚举，示例如下：
>
> ```ts
> export class ExactStockDisplayStrategy implements StockDisplayStrategy {
>   getStockLevel(
>     ctx: RequestContext,
>     productVariant: ProductVariant,
>     saleableStockLevel: number
>   ): string {
>     return saleableStockLevel.toString();
>   }
> }
>
> export const catalogOptions: VendureConfig["catalogOptions"] = {
>   stockDisplayStrategy: new ExactStockDisplayStrategy(),
> };
> ```
   
**4.** 在项目根目录创建 `.env`，添加：
```env
NEXT_PUBLIC_HOST="http://localhost:3000/shop-api".
```
**5.** 本地运行：```npm run dev```。

<br />

## 支付集成

### Stripe 集成
- 本仓库已内置 Stripe 支付；请确保后端已启用 `StripePlugin`。
- 在自定义 `PaymentMethod` 代码中务必包含单词 `stripe`，以便前端加载 Stripe 支付元素。
- 将可发布密钥写入环境变量：
```
NEXT_PUBLIC_STRIPE_KEY=pk_test_t38hl...etc
```
- Stripe 存在“客户跳转确认页 vs Vendure Webhook 回调”竞态。已在 `CheckoutConfirmation` 里用简单重试规避（每 2.5s 重试 5 次），可按需调整。

### Braintree 集成
- 已内置 Braintree；请确保后端启用 `BraintreePlugin`。
- 插件选项中的 `storeCustomersInBraintree` 必须设为 `true`，启用后需执行数据库迁移/同步。

### 管理端配置
![支付配置](docs/支付配置.png)

### 支付页面
![支付配置](docs/支付页面.png)

<br />

## <span><img src="https://github.com/user-attachments/assets/2b98ae79-3b28-4310-8531-8dcacb9822c7" width=24px></span>&nbsp;&nbsp;Zeus
<!-- License: PD. Made by paomedia: https://github.com/paomedia/small-n-flat -->

我们使用 GraphQL Zeus 提供查询/变更的 selector，可视作带类型安全的 GraphQL 片段。

<br />

## <span><img src="https://github.com/user-attachments/assets/8140d8d8-7c6b-4da8-8afd-90a38ec278db" width=24px></span>&nbsp;&nbsp;页面命名规范

为契合领域驱动设计（DDD），页面遵循简单命名约定：

- 每个页面文件命名为 `page-name.page.tsx`，`page-name` 表示页面或路由名；如主页为 `index.page.tsx`。  
- 产品与集合使用 slug 页面：`products`、`collections` 目录下各有 `[slug].page.tsx`，`[slug]` 由后端返回的产品或集合名称替换。便于规模化生成页面，且路由清晰（如 `/collections/electronics/`、`/products/laptop/`）。

<br />
  
此命名方式保持与领域/功能结构一致的清晰目录，便于定位、管理路由并快速处理问题。

<br />

## <span><img src="https://github.com/user-attachments/assets/9c2e6fbb-d109-41bb-8aa0-aa63a30dfd8f" width=24px></span>&nbsp;&nbsp;使用 i18next 的国际化

大多数电商需面向全球客户，因此集成 i18next 以处理多语言，便于快速新增或更新翻译内容。

<br />

i18next 使用方式：
|Element|Description|
|:---|:---|
| **Translation Files** | 为每种语言维护独立的 JSON 翻译文件，包含键与对应文案。例如英文首页：`public/locales/en/homePage.json` |
| **Locale Configuration** | 根据用户选择的 locale 加载对应翻译文件。 |
| **Integration with React** | 通过 `next-i18next` 集成到 React，使用 `useTranslation` 获取匹配的翻译。 |

<br />

示例：
```ts
import { useTranslation } from 'next-i18next';

export const Home: React.FC = () => {
    const { t } = useTranslation('homepage');

    return (
        <Layout>
                <Hero
                    cta={t('hero-cta')}
                    h1={t('hero-h1')}
                    h2={t('hero-h2')}
                    desc={t('hero-p')}
                    link="/collections/all"
                />
        </Layout>
    );
};
```

> [!TIP]
> 可用 [DevTranslate](https://devtranslate.app) 将 json 一次翻译至最多 28 种语言，快速完成本地化。

<br />

## 外观

## <span><img src="https://github.com/user-attachments/assets/056cc59d-2b1c-47aa-b259-ac10efbf5f57" width=24px></span>&nbsp;&nbsp;图标

Lucide Icons 是开源 SVG 图标库，收录上千图标并按官方包分类，方便挑选。

- 自行查看：[lucide.dev](https://lucide.dev/)。

<br />

## <span><img src="https://github.com/user-attachments/assets/60bd6c23-bc65-4773-a06a-35d3d5315002" width=24px></span>&nbsp;&nbsp;样式

我们基于 styled components 打造类似 Tailwind 的 props 风格引擎。

示例 `Stack` 组件：

```tsx
export const Stack = styled.div<BaseFlexParams>`
    gap: ${p => p.gap || 0};
    display: flex;
    flex-direction: ${p => (p.column ? (p.reverse ? 'column-reverse' : 'column') : p.reverse ? 'row-reverse' : 'row')};
    flex-wrap: ${p => (p.flexWrap ? 'wrap' : 'nowrap')};
    justify-content: ${p =>
        p.justifyBetween ? 'space-between' : p.justifyCenter ? 'center' : p.justifyEnd ? 'end' : 'start'};
    align-items: ${p => (p.itemsCenter ? 'center' : 'initial')};
`;
```

<br />

由于 props 设计与 Tailwind 类似，使用时无需 `className`，如：

```tsx
<Stack column gap="2rem">
  {children}
</Stack>
```

<br />


## <span><img src="https://github.com/user-attachments/assets/dd5e86cf-536e-479d-aa09-460e3964fd28" width=24px></span>&nbsp;&nbsp;主题

主题通过通用函数与 [Emotion](https://emotion.sh/docs/introduction) 提供。

可用 `thv` 读取主题值；或采用 `${p => p.theme}` 的常规写法。

示例：

```tsx
import { thv } from '@/src/theme';
import styled from '@emotion/styled';

export const IconButton = styled.button<{ isActive?: boolean }>`
    color: ${thv.button.icon.front};
    border: 0;
    border-radius: 100%;
    font-weight: 600;
    outline: 0;
    width: 2.4rem;
    height: 2.4rem;
    display: flex;
    align-items: center;
    justify-content: center;
    background: ${p => p.theme.button.icon.back || 'transparent'};
    svg {
        width: 2rem;
        height: 2rem;
    }
    :hover {
        box-shadow: none;
    }
`;

```

<br />

## 更多信息

## <span><img src="https://github.com/user-attachments/assets/3a9c2be0-99dc-4a91-a506-834022adccae" width=24px></span>&nbsp;&nbsp;关于我们

我们是深耕 GraphQL 生态的开发者与贡献者，致力于在 Vendure 领域打造对开发者友好的电商方案，避免依赖诸如 Shopify Liquid 这类笨重过时的栈。

<br />

## <span><img src="https://github.com/user-attachments/assets/8b32f68f-7dfa-46b7-9250-6474998e517a" width=24px></span>&nbsp;&nbsp;有用的链接

- [Zeus 文档](https://graphqleditor.com/docs/tools/zeus/basics/getting-started/)
- [i18next 文档](https://www.i18next.com/)
- [Next.js 文档](https://nextjs.org/docs)
- [React 文档](https://reactjs.org/docs)
- [TypeScript 文档](https://www.typescriptlang.org/docs)

<br />

## <span><img src="https://github.com/user-attachments/assets/fb09df04-1285-43da-8261-a30c5d85a885" width=24px></span>&nbsp;&nbsp;路线图

- [ ] 完成 Starter
- [X] 部署连接演示商店的店面
- [X] 基础购物车功能
- [X] 基础结账流程
- [ ] 设计稿落地
- [X] 基础支付流程
- [X] 基础用户资料
- [X] 商品搜索
- [X] 筛选功能
- [ ] 使用 devtranslate.app 提供本地化
- [ ] 添加静态 Git CMS MDTX
- [ ] 为各页面配置 SEO 与 schema.org
- [ ] 确保各子页面 ISR 可用
- [ ] 迁移到新版路由