# frozen_string_literal: true
# name: discourse-mall-tabs-allinone-36fix-20250820
# about: Mall endpoints + topnav tabs embed (all-in-one; Discourse 3.6 fix)
# version: 0.0.5
# required_version: 3.0.0
# authors: ChatGPT

after_initialize do
  require_dependency 'application_controller'

  module ::MallTabs36; end

  class ::MallTabs36::BaseController < ::ApplicationController
    layout 'no_ember'
    skip_before_action :ensure_logged_in, raise: false
    skip_before_action :redirect_to_login_if_required, raise: false
    skip_before_action :preload_json, raise: false
  end

  class ::MallTabs36::StoreController < ::MallTabs36::BaseController
    def index
      respond_to do |fmt|
        fmt.html { render :index }
        fmt.any  { render html: "<h1>商城 · 正常联通</h1><p>(inline fallback)</p>".html_safe }
      end
    end

    def admin
      raise Discourse::InvalidAccess.new unless current_user&.admin?
      respond_to do |fmt|
        fmt.html { render :admin }
        fmt.any  { render html: "<h1>管理 · 正常联通</h1><p>(inline fallback)</p>".html_safe }
      end
    end
  end

  # Highest priority routes (plus /xmall fallback path)
  Discourse::Application.routes.prepend do
    get '/mall'        => 'mall_tabs36/store#index'
    get '/mall/admin'  => 'mall_tabs36/store#admin'
    get '/xmall'       => 'mall_tabs36/store#index'
    get '/xmall/admin' => 'mall_tabs36/store#admin'
  end
end
